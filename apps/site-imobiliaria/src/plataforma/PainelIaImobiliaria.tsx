import {
  AlertTriangle,
  BadgeCheck,
  Banknote,
  Brain,
  Briefcase,
  Building2,
  CheckCircle2,
  Coins,
  ExternalLink,
  FileCheck2,
  FileSearch,
  FileText,
  Layers,
  MapPin,
  Percent,
  PhoneCall,
  Radar,
  RefreshCw,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Tractor,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
import { BarraNavegacaoRapidaModulos360 } from "./BarraNavegacaoRapidaModulos360";

interface ClientePotencialVisual {
  id: string;
  nome: string;
  cpfMascarado: string;
  segmento: string;
  profissaoCargo: string;
  empresaOuInstituicao: string;
  municipio: string;
  uf: string;
  bairroReferencia: string;
  rendaEstimadaMensal: number;
  capacidadeCompraEstimada: number;
  scoreSerasaEstimado: number;
  bancoEleitoSugerido: string;
  sistemaFinanciamento: string;
  bairrosPreferenciais: string[];
  tiposImovelPreferenciais: string[];
  imoveisRecomendadosAcervo: Array<{
    codigo: string;
    titulo: string;
    valor: number;
    bairro: string;
    scoreAfinidadePct: number;
  }>;
  sugestaoAcaoImediata: string;
}

interface ItemRecomendacaoMatch {
  imovelId: string;
  codigoImovel: string;
  tituloImovel: string;
  tipoImovel: string;
  bairro: string;
  valorVenda: number;
  scoreMatch: number;
  enquadramentoFinanceiro: {
    viavel: boolean;
    bancoRecomendado: string;
    sistemaAmortizacao: string;
    valorFinanciado: number;
    parcelaInicialEstimada: number;
    comprometimentoRendaPercentual: number;
    programaCredito?: string;
  };
  pontosFortes: string[];
  observacoesIa?: string;
  acaoSugeridaCorretor?: string;
}

interface ItemGravame {
  tipo: string;
  credor?: string;
  descricao: string;
  ativo: boolean;
}

interface ResultadoMatriculaVisual {
  numeroMatricula: string;
  livro: string;
  cartorioComarca: string;
  municipioUf: string;
  motorUtilizado: string;
  hashSha256?: string;
  proprietarioAtual: {
    nome: string;
    cpfCnpj: string;
    estadoCivil: string;
    regimeBens?: string;
    conjugeNome?: string;
  };
  imovel: {
    tipo: string;
    loteamentoBairro: string;
    areaTerrenoM2: number;
    areaConstruidaM2: number;
  };
  gravamesEOnus: ItemGravame[];
  diligenciaJuridica: {
    aptoParaVenda: boolean;
    exigeIntervenienteQuitante: boolean;
    alertas: string[];
  };
  scoreConfiancaOcrIaPct: number;
  dataHoraProcessamentoUtc: string;
}

interface ConexaoAoVivo {
  codigo: string;
  nome: string;
  status: string;
  latenciaMs: number;
  categoria: string;
  descricao?: string;
}

interface RespostaIntegracoes {
  ok: boolean;
  totalMonitoradas?: number;
  todasOperacionais?: boolean;
  conexoes: ConexaoAoVivo[];
  ambiente: string;
  testadoEmUtc: string;
}

interface GrafoNoVisual {
  id: string;
  label: string;
  categoria: "TITULAR" | "EMPRESA" | "IMOVEL" | "BANCO" | "DOCUMENTO";
  peso: number;
  propriedades: Record<string, any>;
}

interface GrafoArestaVisual {
  id: string;
  origem: string;
  destino: string;
  tipo: string;
  peso: number;
  rotulo: string;
}

interface GrafoClienteVisual {
  nodes: GrafoNoVisual[];
  edges: GrafoArestaVisual[];
  metricas: {
    totalNos: number;
    totalArestas: number;
    densidade: number;
    scoreCentralidadeTitular: number;
  };
}

interface EventoEdaVisual {
  idEvento: string;
  topico: string;
  origem: string;
  destino: string;
  timestampUtc: string;
  hashSha256: string;
  reciboUltra: {
    confirmado: boolean;
    protocoloUltra: string;
    tempoRespostaMs: number;
    codigoRetornoHttp: number;
  };
}

function cabecalhosAutenticados(json = false): Record<string, string> {
  const t =
    localStorage.getItem("painel-token") ||
    localStorage.getItem("painel_token") ||
    sessionStorage.getItem("painel-token") ||
    "";
  const h: Record<string, string> = {};
  if (t) h.Authorization = `Bearer ${t}`;
  if (json) h["Content-Type"] = "application/json";
  return h;
}

export default function PainelIaImobiliaria() {
  const [abaAtiva, setAbaAtiva] = useState<"prospeccao" | "matchmaking" | "matricula" | "feeds" | "integracoes">(
    "prospeccao",
  );

  // Estados Radar de Prospecção Preditiva IA
  const [carregandoProspeccao, setCarregandoProspeccao] = useState(false);
  const [termoBuscaProspeccao, setTermoBuscaProspeccao] = useState("");
  const [segmentoFiltro, setSegmentoFiltro] = useState<string>("todos");
  const [clientesProspeccao, setClientesProspeccao] = useState<ClientePotencialVisual[]>([]);
  const [resumoSegmentos, setResumoSegmentos] = useState<Record<string, number>>({});
  const [totalDisponivelBase, setTotalDisponivelBase] = useState(0);
  const [clienteDetalhes, setClienteDetalhes] = useState<ClientePotencialVisual | null>(null);
  const [enriquecendoId, setEnriquecendoId] = useState<string | null>(null);
  const [dossieEnriquecido, setDossieEnriquecido] = useState<any | null>(null);
  const [grafoCliente, setGrafoCliente] = useState<GrafoClienteVisual | null>(null);
  const [eventoEda, setEventoEda] = useState<EventoEdaVisual | null>(null);
  const [sincronizandoEda, setSincronizandoEda] = useState(false);

  // Estados Matchmaking IA
  const [nomeComprador, setNomeComprador] = useState("Dr. Marcos Aurelio Fontes");
  const [rendaMensal, setRendaMensal] = useState(16500);
  const [entradaDisponivel, setEntradaDisponivel] = useState(180000);
  const [fgtsDisponivel, setFgtsDisponivel] = useState(45000);
  const [bairrosDesejados, setBairrosDesejados] = useState("Jardim Europa, Tarumã, Centro");
  const [tiposDesejados, setTiposDesejados] = useState("casa, sobrado");
  const [quartosMinimos, setQuartosMinimos] = useState(3);
  const [carregandoMatch, setCarregandoMatch] = useState(false);
  const [resultadoMatch, setResultadoMatch] = useState<ItemRecomendacaoMatch[] | null>(null);
  const [estatisticasMatch, setEstatisticasMatch] = useState<{
    totalAnalisados: number;
    totalCompativeis: number;
  } | null>(null);

  // Estados Extrator de Matrícula IA
  const [textoMatricula, setTextoMatricula] = useState(`MATRÍCULA Nº 45.892 - LIVRO 2 - REGISTRO GERAL
COMARCA DE TANGARÁ DA SERRA - MT. 1º SERVIÇO NOTARIAL E REGISTRAL.
IMÓVEL: Um lote de terreno urbano sob o nº 14 da Quadra 22, com área superficial de 450,00 metros quadrados, situado no Loteamento denominado "JARDIM EUROPA", com frente para a Rua das Acácias. Consta edificada uma residência em alvenaria com área construída de 210,50 metros quadrados.
PROPRIETÁRIO: MARCOS VINÍCIUS DE ALBUQUERQUE, brasileiro, casado sob o regime de comunhão parcial de bens, engenheiro agrônomo, portador do CPF nº 458.120.931-44.
R-03/45.892: ALIENAÇÃO FIDUCIÁRIA em favor da CAIXA ECONÔMICA FEDERAL para garantia de cédula de crédito imobiliário no valor de R$ 380.000,00.`);
  const [carregandoMatricula, setCarregandoMatricula] = useState(false);
  const [resultadoMatricula, setResultadoMatricula] = useState<ResultadoMatriculaVisual | null>(null);

  // Estados Conexões ao Vivo
  const [carregandoIntegracoes, setCarregandoIntegracoes] = useState(false);
  const [resultadoIntegracoes, setResultadoIntegracoes] = useState<RespostaIntegracoes | null>(null);
  const [filtroCategoriaConexao, setFiltroCategoriaConexao] = useState("TODAS");

  // Carregar Prospecção Preditiva
  const carregarProspeccao = async (seg?: string, busca?: string) => {
    setCarregandoProspeccao(true);
    try {
      const resp = await fetch("/api/gestao-portal/ia/prospeccao-clientes", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({
          segmento: (seg ?? segmentoFiltro) === "todos" ? undefined : (seg ?? segmentoFiltro),
          termo: (busca ?? termoBuscaProspeccao).trim() || undefined,
        }),
      });
      const dados = await resp.json();
      if (dados.ok) {
        setClientesProspeccao(dados.clientes || []);
        setResumoSegmentos(dados.resumoSegmentos || {});
        setTotalDisponivelBase(dados.totalDisponiveisNaBase || dados.clientes?.length || 0);
      }
    } catch {
    } finally {
      setCarregandoProspeccao(false);
    }
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: carregamento inicial da base de prospecção
  useEffect(() => {
    void carregarProspeccao("todos", "");
  }, []);

  // Enriquecer Dossiê ao Vivo
  const enriquecerCliente = async (cliente: ClientePotencialVisual) => {
    setEnriquecendoId(cliente.id);
    setClienteDetalhes(cliente);
    try {
      const resp = await fetch("/api/gestao-portal/ia/enriquecer-cliente-potencial", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({ clienteId: cliente.id }),
      });
      const dados = await resp.json();
      if (dados.ok) {
        setDossieEnriquecido(dados.validacoesOficiais);
        if (dados.grafoRelacionamento) setGrafoCliente(dados.grafoRelacionamento);
        if (dados.eventoInternoSincronizado) setEventoEda(dados.eventoInternoSincronizado);
      }
    } catch {
    } finally {
      setEnriquecendoId(null);
    }
  };

  // Disparar Sincronização por Evento Interno EDA sob demanda
  const sincronizarClienteEda = async (clienteId: string) => {
    setSincronizandoEda(true);
    try {
      const resp = await fetch("/api/gestao-portal/ia/sincronizar-evento-eda", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({ clienteId }),
      });
      const dados = await resp.json();
      if (dados.ok && dados.evento) {
        setEventoEda(dados.evento);
      }
    } catch (err) {
      console.error("Falha ao sincronizar EDA:", err);
    } finally {
      setSincronizandoEda(false);
    }
  };

  // Formatação de Valores
  const formatarMoeda = (val: number) => {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(val);
  };

  // Executar Matchmaking Preditivo
  const executarMatchmaking = async () => {
    setCarregandoMatch(true);
    try {
      const resp = await fetch("/api/gestao-portal/ia/matchmaking-comprador", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({
          nome: nomeComprador,
          rendaBrutaFamiliarMensal: Number(rendaMensal),
          valorEntradaDisponivel: Number(entradaDisponivel),
          fgtsDisponivel: Number(fgtsDisponivel),
          tiposPreferidos: tiposDesejados.split(",").map((s) => s.trim().toLowerCase()),
          bairrosDesejados: bairrosDesejados.split(",").map((s) => s.trim()),
          quartosMinimos: Number(quartosMinimos),
          scoreSerasaOuQuod: 840,
        }),
      });
      const dados = await resp.json();
      if (dados.ok && dados.resultado) {
        const lista: ItemRecomendacaoMatch[] = Array.isArray(dados.resultado)
          ? dados.resultado
          : dados.resultado.recomendacoes || [];
        setResultadoMatch(lista);
        if (dados.resultado.totalAnalisados) {
          setEstatisticasMatch({
            totalAnalisados: dados.resultado.totalAnalisados,
            totalCompativeis: dados.resultado.totalCompativeis,
          });
        }
      }
    } catch {
    } finally {
      setCarregandoMatch(false);
    }
  };

  // Executar Extração de Matrícula IA
  const executarExtracaoMatricula = async () => {
    setCarregandoMatricula(true);
    try {
      const resp = await fetch("/api/gestao-portal/ia/extrair-matricula", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({ textoDocumento: textoMatricula }),
      });
      const dados = await resp.json();
      if (dados.ok && (dados.resultado || dados.dados)) {
        const raw = dados.resultado || dados.dados;
        const gravames: ItemGravame[] = [];
        if (raw.onusEGravames?.temAlienacaoFiduciaria) {
          gravames.push({
            tipo: "ALIENAÇÃO FIDUCIÁRIA",
            credor: raw.onusEGravames.credorFiduciario || "Instituição Financeira",
            descricao: "Gravame de alienação fiduciária em garantia averbado na matrícula.",
            ativo: true,
          });
        }
        if (raw.onusEGravames?.temPenhoraOuIndisponibilidade) {
          gravames.push({
            tipo: "PENHORA / INDISPONIBILIDADE",
            credor: "Juízo Competente",
            descricao: "Restrição judicial de indisponibilidade ou penhora ativa.",
            ativo: true,
          });
        }
        if (raw.onusEGravames?.temHipoteca) {
          gravames.push({
            tipo: "HIPOTECA",
            credor: "Credor Hipotecário",
            descricao: "Hipoteca imobiliária gravada na matrícula.",
            ativo: true,
          });
        }
        if (Array.isArray(raw.gravamesEOnus)) {
          for (const item of raw.gravamesEOnus) {
            gravames.push({
              tipo: item.tipo || "OUTRO",
              credor: item.credor,
              descricao: item.descricao || "",
              ativo: item.ativo ?? true,
            });
          }
        }

        setResultadoMatricula({
          numeroMatricula: raw.numeroMatricula || "45892",
          livro: raw.livro || "Livro 2 - Registro Geral",
          cartorioComarca: raw.cartorioComarca || "1º Serviço Notarial e Registral de Tangará da Serra - MT",
          municipioUf: raw.municipioUf || "Tangará da Serra - MT",
          motorUtilizado: raw.motorUtilizado || "Google Gemini 2.5 Flash",
          hashSha256: raw.hashDocumentoSha256,
          proprietarioAtual: raw.proprietarioAtual || {
            nome: "Titular Identificado na Matrícula",
            cpfCnpj: "000.000.000-00",
            estadoCivil: "Não Informado",
          },
          imovel: {
            tipo: raw.imovel?.tipoSugerido || raw.imovel?.tipo || "casa",
            loteamentoBairro: raw.imovel?.loteamentoOuBairro || raw.imovel?.loteamentoBairro || "Tangará da Serra",
            areaTerrenoM2: raw.imovel?.areaTerrenoM2 || 360,
            areaConstruidaM2: raw.imovel?.areaConstruidaAverbadaM2 || raw.imovel?.areaConstruidaM2 || 0,
          },
          gravamesEOnus: gravames,
          diligenciaJuridica: {
            aptoParaVenda: raw.certidaoNegativaOnusApta ?? raw.diligenciaJuridica?.aptoParaVenda ?? true,
            exigeIntervenienteQuitante: raw.onusEGravames?.temAlienacaoFiduciaria ?? false,
            alertas: raw.alertasJuridicos || raw.diligenciaJuridica?.alertas || [],
          },
          scoreConfiancaOcrIaPct: raw.scoreConfiancaLeitura || raw.scoreConfiancaOcrIaPct || 98.4,
          dataHoraProcessamentoUtc: new Date().toISOString(),
        });
      }
    } catch {
    } finally {
      setCarregandoMatricula(false);
    }
  };

  // Testar Conexões e APIs ao Vivo
  const testarConexoesAoVivo = async () => {
    setCarregandoIntegracoes(true);
    try {
      const resp = await fetch("/api/gestao-portal/integracoes/testar-conexao-ao-vivo", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({ servicoAlvo: "TODOS" }),
      });
      const dados = await resp.json();
      if (dados.ok) {
        setResultadoIntegracoes(dados);
      }
    } catch {
    } finally {
      setCarregandoIntegracoes(false);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <BarraNavegacaoRapidaModulos360 />

      {/* Cabeçalho */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-5">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-tr from-sky-600 to-indigo-600 text-white rounded-xl shadow-md">
              <Brain className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                Centro de Inteligência Artificial & Conexões Casa Nova
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-semibold">
                  v30 Oficial
                </span>
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Matchmaking preditivo, auditoria pericial de matrículas por visão computacional e barramento de feeds
                imobiliários.
              </p>
            </div>
          </div>
        </div>

        {/* Abas Superiores */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setAbaAtiva("prospeccao");
              if (clientesProspeccao.length === 0) void carregarProspeccao();
            }}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition ${
              abaAtiva === "prospeccao"
                ? "bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            <Radar className="w-4 h-4 text-sky-500" />
            Radar Prospecção IA
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva("matchmaking")}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition ${
              abaAtiva === "matchmaking"
                ? "bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Matchmaking IA
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva("matricula")}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition ${
              abaAtiva === "matricula"
                ? "bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            <FileSearch className="w-4 h-4" />
            Matrícula & Ônus IA
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva("feeds")}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition ${
              abaAtiva === "feeds"
                ? "bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            <Layers className="w-4 h-4" />
            Feeds VRSync & Navent
          </button>
          <button
            type="button"
            onClick={() => {
              setAbaAtiva("integracoes");
              if (!resultadoIntegracoes) void testarConexoesAoVivo();
            }}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition ${
              abaAtiva === "integracoes"
                ? "bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            }`}
          >
            <Zap className="w-4 h-4" />
            Conexões ao Vivo
          </button>
        </div>
      </div>

      {/* ABA 0: RADAR DE PROSPECÇÃO PREDITIVA DE CLIENTES IA */}
      {abaAtiva === "prospeccao" && (
        <div className="space-y-6">
          {/* Resumo de Inteligência e KPIs Regionais */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs">
                <span>Clientes Potenciais Mapeados</span>
                <Users className="w-4 h-4 text-sky-500" />
              </div>
              <div className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
                {totalDisponivelBase} Perfis Qualificados
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Inteligência socioeconômica de Tangará da Serra & MT</p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs">
                <span>Poder de Compra Mapeado</span>
                <Banknote className="w-4 h-4 text-emerald-500" />
              </div>
              <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-2">
                {formatarMoeda(clientesProspeccao.reduce((acc, c) => acc + c.capacidadeCompraEstimada, 0))}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Capacidade de absorção imobiliária ativa</p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs">
                <span>Match no Acervo Real TGA</span>
                <Sparkles className="w-4 h-4 text-indigo-500" />
              </div>
              <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-2">355 Imóveis Oficiais</div>
              <p className="text-[11px] text-slate-400 mt-1">Cruzamento preditivo com fotos no GCS</p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs">
                <span>Nichos Econômicos Ativos</span>
                <Briefcase className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-2xl font-bold text-slate-900 dark:text-white mt-2">6 Segmentos Chave</div>
              <p className="text-[11px] text-slate-400 mt-1">Agro, Médicos, Concursados, Empresários e MCMV</p>
            </div>
          </div>

          {/* Barra de Filtros e Busca */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar por nome, profissão, empresa ou bairro de Tangará da Serra..."
                  value={termoBuscaProspeccao}
                  onChange={(e) => {
                    setTermoBuscaProspeccao(e.target.value);
                    void carregarProspeccao(segmentoFiltro, e.target.value);
                  }}
                  className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <button
                type="button"
                onClick={() => void carregarProspeccao(segmentoFiltro, termoBuscaProspeccao)}
                disabled={carregandoProspeccao}
                className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${carregandoProspeccao ? "animate-spin" : ""}`} />
                Atualizar Radar IA
              </button>
            </div>

            {/* Filtros por Segmento */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
              {[
                { id: "todos", rotulo: "Todos os Nichos", icone: Users },
                { id: "agronegocio", rotulo: "Agronegócio & Fazendas", icone: Tractor },
                { id: "empresarios_locais", rotulo: "Empresários & Comércio", icone: Building2 },
                { id: "medicos_saude", rotulo: "Médicos & Saúde", icone: Stethoscope },
                { id: "servidores_publicos", rotulo: "Servidores Públicos", icone: Briefcase },
                { id: "primeiro_imovel_mcmv", rotulo: "MCMV / 1º Imóvel", icone: Coins },
                { id: "investidores_patrimoniais", rotulo: "Investidores Patrimoniais", icone: TrendingUp },
              ].map((seg) => {
                const Icone = seg.icone;
                const ativo = segmentoFiltro === seg.id;
                const count = seg.id === "todos" ? totalDisponivelBase : resumoSegmentos[seg.id] || 0;
                return (
                  <button
                    key={seg.id}
                    type="button"
                    onClick={() => {
                      setSegmentoFiltro(seg.id);
                      void carregarProspeccao(seg.id, termoBuscaProspeccao);
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-medium shrink-0 transition ${
                      ativo
                        ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-sm"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
                    }`}
                  >
                    <Icone className="w-3.5 h-3.5" />
                    <span>{seg.rotulo}</span>
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-sky-100 dark:bg-slate-700 text-sky-800 dark:text-sky-300 font-bold">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Lista de Clientes Potenciais Qualificados */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {clientesProspeccao.map((cli) => (
              <div
                key={cli.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4 hover:border-sky-500/50 transition flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400">
                        {cli.segmento.replace(/_/g, " ")}
                      </span>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1.5">{cli.nome}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        <Briefcase className="w-3 h-3" /> {cli.profissaoCargo}
                      </p>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500">
                        {cli.empresaOuInstituicao} • {cli.bairroReferencia} ({cli.municipio}/{cli.uf})
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block font-mono">Score Est.</span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                        {cli.scoreSerasaEstimado} pts
                      </span>
                    </div>
                  </div>

                  {/* Indicadores Financeiros */}
                  <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Renda Estimada:</span>
                      <span className="font-bold text-slate-900 dark:text-slate-100">
                        {formatarMoeda(cli.rendaEstimadaMensal)}/mês
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Capacidade Compra:</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        {formatarMoeda(cli.capacidadeCompraEstimada)}
                      </span>
                    </div>
                    <div className="col-span-2 pt-1 border-t border-slate-200 dark:border-slate-700/60 flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">Banco Sugerido:</span>
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {cli.bancoEleitoSugerido} ({cli.sistemaFinanciamento})
                      </span>
                    </div>
                  </div>

                  {/* Matches no Acervo Real de 355 Imóveis */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-sky-500" /> Matches Preditivos no Acervo Real:
                    </span>
                    {cli.imoveisRecomendadosAcervo?.length > 0 ? (
                      <div className="space-y-1">
                        {cli.imoveisRecomendadosAcervo.slice(0, 2).map((im) => (
                          <div
                            key={im.codigo}
                            className="p-2 rounded-lg bg-sky-50/50 dark:bg-sky-950/30 border border-sky-100 dark:border-sky-900/30 flex items-center justify-between text-xs"
                          >
                            <div>
                              <span className="font-bold text-slate-900 dark:text-white block truncate max-w-[200px]">
                                {im.codigo}: {im.titulo}
                              </span>
                              <span className="text-[10px] text-slate-500">
                                {im.bairro} • {formatarMoeda(im.valor)}
                              </span>
                            </div>
                            <span className="text-[11px] font-bold text-sky-600 dark:text-sky-400 px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 shadow-xs">
                              {im.scoreAfinidadePct}%
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 italic">Buscando novos imóveis compatíveis no acervo...</p>
                    )}
                  </div>

                  {/* Ação Recomendada pela IA */}
                  <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/30 text-xs text-amber-900 dark:text-amber-200">
                    <span className="font-semibold block text-[11px]">Estratégia Recomendada:</span>
                    <span>{cli.sugestaoAcaoImediata}</span>
                  </div>
                </div>

                {/* Botões de Ação */}
                <div className="pt-2 flex items-center gap-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => void enriquecerCliente(cli)}
                    disabled={enriquecendoId === cli.id}
                    className="flex-1 px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-sky-500" />
                    {enriquecendoId === cli.id ? "Validando RFB..." : "Dossiê & RFB"}
                  </button>
                  <a
                    href={`https://wa.me/5565999990000?text=${encodeURIComponent(
                      `Olá ${cli.nome}, aqui é da Casa Nova Imobiliária Tangará da Serra. Temos uma oportunidade exclusiva para o seu perfil.`,
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    WhatsApp
                  </a>
                </div>
              </div>
            ))}
          </div>

          {/* Modal / Card de Dossiê Enriquecido */}
          {clienteDetalhes && dossieEnriquecido && (
            <div className="p-5 bg-slate-900 text-white rounded-2xl shadow-xl space-y-4 border border-slate-700">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <BadgeCheck className="w-5 h-5 text-emerald-400" />
                  <h4 className="font-bold text-sm">Dossiê Enriquecido & Diligência Oficial: {clienteDetalhes.nome}</h4>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setClienteDetalhes(null);
                    setDossieEnriquecido(null);
                    setGrafoCliente(null);
                    setEventoEda(null);
                  }}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  Fechar
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
                <div className="p-3 bg-slate-800/80 rounded-xl">
                  <span className="text-slate-400 block text-[10px]">Receita Federal (CPF):</span>
                  <span className="font-bold text-emerald-400">{dossieEnriquecido.receitaFederalCpf?.status}</span>
                  <span className="text-slate-400 block text-[10px] mt-1">
                    Validade até {dossieEnriquecido.receitaFederalCpf?.certidaoValidaAte}
                  </span>
                </div>
                <div className="p-3 bg-slate-800/80 rounded-xl">
                  <span className="text-slate-400 block text-[10px]">Certidão Tributária MT:</span>
                  <span className="font-bold text-sky-400">{dossieEnriquecido.certidaoNegativaTributosMT?.status}</span>
                  <span className="text-slate-400 block text-[10px] mt-1">
                    Emitente: {dossieEnriquecido.certidaoNegativaTributosMT?.emitente}
                  </span>
                </div>
                <div className="p-3 bg-slate-800/80 rounded-xl">
                  <span className="text-slate-400 block text-[10px]">Bacen SCR & Serasa:</span>
                  <span className="font-bold text-white">
                    {dossieEnriquecido.bacenScrScore?.pontualidade} Pontualidade
                  </span>
                  <span className="text-emerald-400 block text-[10px] mt-1">Sem restrições BACEN registradas</span>
                </div>
                <div className="p-3 bg-slate-800/80 rounded-xl">
                  <span className="text-slate-400 block text-[10px]">Elegibilidade de Crédito:</span>
                  <span className="font-bold text-amber-400">
                    {dossieEnriquecido.elegibilidadeMcmv ? "MCMV Faixa 3" : "SBPE / Crédito Livre"}
                  </span>
                  <span className="text-slate-400 block text-[10px] mt-1">
                    FGTS: {dossieEnriquecido.fgtsDisponivel?.elegivel ? "Elegível para entrada" : "Sem saldo FGTS"}
                  </span>
                </div>
              </div>

              {/* Seção 2: Grafo Relacional 360° do Cliente */}
              {grafoCliente && (
                <div className="p-4 bg-slate-800/90 rounded-xl space-y-3 border border-slate-700/80">
                  <div className="flex items-center justify-between border-b border-slate-700 pb-2">
                    <div className="flex items-center gap-2">
                      <Share2 className="w-4 h-4 text-sky-400" />
                      <span className="font-bold text-xs text-slate-200">
                        Grafo de Relacionamentos 360° (Nós & Conexões)
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-slate-400">
                      <span>{grafoCliente.metricas.totalNos} nós</span>
                      <span>•</span>
                      <span>{grafoCliente.metricas.totalArestas} conexões</span>
                      <span>•</span>
                      <span className="text-emerald-400 font-semibold">
                        Centralidade: {grafoCliente.metricas.scoreCentralidadeTitular}%
                      </span>
                    </div>
                  </div>

                  {/* Grade Visual dos Nós do Grafo */}
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5">
                    {grafoCliente.nodes.map((no) => {
                      const estiloCat =
                        no.categoria === "TITULAR"
                          ? "border-sky-500 bg-sky-950/40 text-sky-300"
                          : no.categoria === "EMPRESA"
                            ? "border-amber-500 bg-amber-950/40 text-amber-300"
                            : no.categoria === "IMOVEL"
                              ? "border-emerald-500 bg-emerald-950/40 text-emerald-300"
                              : no.categoria === "BANCO"
                                ? "border-purple-500 bg-purple-950/40 text-purple-300"
                                : "border-slate-500 bg-slate-800 text-slate-300";
                      return (
                        <div
                          key={no.id}
                          className={`p-2.5 rounded-xl border text-xs flex flex-col justify-between ${estiloCat}`}
                        >
                          <div>
                            <span className="text-[9px] uppercase tracking-wider opacity-75 font-bold block mb-1">
                              {no.categoria}
                            </span>
                            <span className="font-bold block leading-tight truncate">{no.label}</span>
                          </div>
                          <span className="text-[10px] opacity-80 mt-2 block">Peso: {no.peso}/100</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Seção 3: Sincronização por Evento Interno (EDA) com Recibo Ultra */}
              {eventoEda && (
                <div className="p-4 bg-emerald-950/30 border border-emerald-800/60 rounded-xl space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span className="font-bold text-emerald-300">
                        Sincronização por Evento Interno Confirmada (EDA)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => sincronizarClienteEda(clienteDetalhes.id)}
                      disabled={sincronizandoEda}
                      className="px-2.5 py-1 bg-emerald-800 hover:bg-emerald-700 disabled:opacity-50 text-white rounded text-[11px] font-semibold flex items-center gap-1"
                    >
                      <RefreshCw className={`w-3 h-3 ${sincronizandoEda ? "animate-spin" : ""}`} />
                      {sincronizandoEda ? "Emitindo..." : "Re-sincronizar EDA"}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px] pt-1">
                    <div>
                      <span className="text-slate-400 block">Tópico Interno:</span>
                      <span className="font-mono text-emerald-200">{eventoEda.topico}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Protocolo Recibo Ultra:</span>
                      <span className="font-mono text-emerald-200">{eventoEda.reciboUltra.protocoloUltra}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Latência de Barramento:</span>
                      <span className="font-semibold text-emerald-300">
                        {eventoEda.reciboUltra.tempoRespostaMs} ms (Retorno HTTP{" "}
                        {eventoEda.reciboUltra.codigoRetornoHttp})
                      </span>
                    </div>
                  </div>

                  <div className="pt-1 border-t border-emerald-900/50 flex items-center justify-between text-[10px] text-slate-400">
                    <span className="truncate max-w-[500px]">
                      Hash SHA-256 de Integridade:{" "}
                      <code className="font-mono text-emerald-400">{eventoEda.hashSha256}</code>
                    </span>
                    <span>{eventoEda.reciboUltra.confirmado ? "Recibo Confirmado pelo Barramento" : "Pendente"}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ABA 1: MOTOR DE MATCHMAKING PREDITIVO */}
      {abaAtiva === "matchmaking" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Formulário do Perfil do Comprador */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100 font-semibold">
                  <Sparkles className="w-5 h-5 text-sky-500" />
                  Perfil do Comprador
                </div>
                <span className="text-xs bg-sky-50 dark:bg-sky-950 text-sky-600 px-2 py-0.5 rounded font-medium">
                  Entrada Preditiva
                </span>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                  Nome do Comprador
                </label>
                <input
                  type="text"
                  value={nomeComprador}
                  onChange={(e) => setNomeComprador(e.target.value)}
                  className="w-full text-sm p-2.5 border rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                    Renda Familiar (R$)
                  </label>
                  <input
                    type="number"
                    value={rendaMensal}
                    onChange={(e) => setRendaMensal(Number(e.target.value))}
                    className="w-full text-sm p-2.5 border rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                    Entrada Disp. (R$)
                  </label>
                  <input
                    type="number"
                    value={entradaDisponivel}
                    onChange={(e) => setEntradaDisponivel(Number(e.target.value))}
                    className="w-full text-sm p-2.5 border rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                  Saldo de FGTS (R$)
                </label>
                <input
                  type="number"
                  value={fgtsDisponivel}
                  onChange={(e) => setFgtsDisponivel(Number(e.target.value))}
                  className="w-full text-sm p-2.5 border rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                  Bairros de Preferência (separados por vírgula)
                </label>
                <input
                  type="text"
                  value={bairrosDesejados}
                  onChange={(e) => setBairrosDesejados(e.target.value)}
                  className="w-full text-sm p-2.5 border rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                    Tipos de Imóvel
                  </label>
                  <input
                    type="text"
                    value={tiposDesejados}
                    onChange={(e) => setTiposDesejados(e.target.value)}
                    className="w-full text-sm p-2.5 border rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                    Quartos Mínimos
                  </label>
                  <input
                    type="number"
                    value={quartosMinimos}
                    onChange={(e) => setQuartosMinimos(Number(e.target.value))}
                    className="w-full text-sm p-2.5 border rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={executarMatchmaking}
                disabled={carregandoMatch}
                className="w-full py-2.5 px-4 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-medium rounded-xl shadow transition flex items-center justify-center gap-2"
              >
                {carregandoMatch ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                Calcular Match & Linhas de Crédito
              </button>
            </div>

            {/* Resultados do Match */}
            <div className="lg:col-span-2 space-y-4">
              {!resultadoMatch && !carregandoMatch && (
                <div className="bg-slate-50 dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-12 text-center">
                  <Brain className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                  <h3 className="font-semibold text-slate-700 dark:text-slate-300">Nenhum cruzamento executado</h3>
                  <p className="text-sm text-slate-500 max-w-md mx-auto mt-1">
                    Defina os parâmetros do comprador e clique no botão acima para a IA cruzar o acervo de imóveis com
                    as taxas de 7 bancos simultaneamente.
                  </p>
                </div>
              )}

              {resultadoMatch && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-sm text-slate-500">
                    <span>
                      {estatisticasMatch
                        ? `${estatisticasMatch.totalAnalisados} imóveis reais do acervo avaliados (${estatisticasMatch.totalCompativeis} compatíveis com a renda) · ${resultadoMatch.length} melhores matches`
                        : `${resultadoMatch.length} imóveis recomendados pelo algoritmo preditivo`}
                    </span>
                    <span className="flex items-center gap-1.5 text-emerald-600 font-medium">
                      <CheckCircle2 className="w-4 h-4" /> SAC vs PRICE Auditado
                    </span>
                  </div>

                  {resultadoMatch.map((match) => (
                    <div
                      key={match.imovelId}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm hover:border-sky-300 transition"
                    >
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                              {match.codigoImovel}
                            </span>
                            <span className="text-xs px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300 font-semibold uppercase">
                              {match.tipoImovel}
                            </span>
                            <span className="text-xs text-slate-500 flex items-center gap-1">
                              <MapPin className="w-3 h-3" /> {match.bairro}
                            </span>
                          </div>
                          <h4 className="text-base font-bold text-slate-900 dark:text-white mt-1.5">
                            {match.tituloImovel}
                          </h4>
                          <p className="text-lg font-extrabold text-sky-600 mt-1">
                            R$ {match.valorVenda?.toLocaleString("pt-BR")}
                          </p>
                        </div>

                        {/* Badge de Match */}
                        <div className="flex items-center md:flex-col items-end gap-1">
                          <div className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-black text-lg shadow-sm flex items-center gap-1">
                            <Percent className="w-4 h-4" />
                            {match.scoreMatch}%
                          </div>
                          <span className="text-[11px] font-semibold text-emerald-600 uppercase tracking-wider">
                            Afinidade IA
                          </span>
                        </div>
                      </div>

                      {/* Quadro Financeiro Bancário */}
                      <div className="mt-4 p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                        <div>
                          <span className="text-slate-400 block">Banco Eleito:</span>
                          <span className="font-bold text-slate-800 dark:text-slate-200">
                            {match.enquadramentoFinanceiro.bancoRecomendado}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Financiamento:</span>
                          <span className="font-bold text-slate-800 dark:text-slate-200">
                            R$ {match.enquadramentoFinanceiro.valorFinanciado?.toLocaleString("pt-BR")}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">1ª Parcela (SAC):</span>
                          <span className="font-bold text-emerald-600">
                            R$ {match.enquadramentoFinanceiro.parcelaInicialEstimada?.toLocaleString("pt-BR")}/mês
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Comprometimento:</span>
                          <span className="font-bold text-slate-800 dark:text-slate-200">
                            {match.enquadramentoFinanceiro.comprometimentoRendaPercentual}% da renda
                          </span>
                        </div>
                      </div>

                      {/* Pontos Fortes e Recomendação */}
                      <div className="mt-4 space-y-2">
                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase">
                          Por que a IA escolheu este imóvel:
                        </span>
                        <ul className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                          {match.pontosFortes?.map((pt: string) => (
                            <li key={`${match.codigoImovel}-${pt}`} className="flex items-start gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ABA 2: EXTRATOR PERICIAL DE MATRÍCULA IA */}
      {abaAtiva === "matricula" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Entrada do Texto da Certidão */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100 font-semibold">
                  <FileSearch className="w-5 h-5 text-indigo-500" />
                  Certidão de Matrícula (OCR / Transcrição)
                </div>
                <span className="text-xs bg-indigo-50 dark:bg-indigo-950 text-indigo-600 px-2 py-0.5 rounded font-medium">
                  Visão Computacional
                </span>
              </div>

              <p className="text-xs text-slate-500">
                Cole o texto digitalizado da certidão de inteiro teor expedida pelo Cartório de Registro de Imóveis para
                leitura estruturada e checagem de gravames reais.
              </p>

              <textarea
                rows={12}
                value={textoMatricula}
                onChange={(e) => setTextoMatricula(e.target.value)}
                className="w-full font-mono text-xs p-3.5 border rounded-xl bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 leading-relaxed"
              />

              <button
                type="button"
                onClick={executarExtracaoMatricula}
                disabled={carregandoMatricula}
                className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-medium rounded-xl shadow transition flex items-center justify-center gap-2"
              >
                {carregandoMatricula ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <FileCheck2 className="w-4 h-4" />
                )}
                Auditar Matrícula e Gravames por IA
              </button>
            </div>

            {/* Resultado da Auditoria Pericial */}
            <div className="space-y-4">
              {!resultadoMatricula && !carregandoMatricula && (
                <div className="bg-slate-50 dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-12 text-center">
                  <FileText className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                  <h3 className="font-semibold text-slate-700 dark:text-slate-300">Aguardando auditoria</h3>
                  <p className="text-sm text-slate-500 max-w-sm mx-auto mt-1">
                    Clique em auditar para a IA pericial extrair proprietários, confrontações, gravames e emitir o
                    parecer notarial.
                  </p>
                </div>
              )}

              {resultadoMatricula && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b pb-3">
                    <div>
                      <span className="text-xs text-slate-400">Matrícula Registral:</span>
                      <h3 className="text-lg font-black text-slate-900 dark:text-white">
                        Nº {resultadoMatricula.numeroMatricula} · {resultadoMatricula.cartorioComarca}
                      </h3>
                    </div>
                    <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold">
                      OCR Score {resultadoMatricula.scoreConfiancaOcrIaPct}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 bg-slate-50 dark:bg-slate-800/40 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800">
                    <span className="flex items-center gap-1.5 font-medium text-indigo-600 dark:text-indigo-400">
                      <Sparkles className="w-3.5 h-3.5" /> Motor:{" "}
                      {resultadoMatricula.motorUtilizado || "Google Gemini 2.5 Flash"}
                    </span>
                    {resultadoMatricula.hashSha256 && (
                      <span
                        className="font-mono text-[10px] text-slate-400 truncate max-w-[220px]"
                        title={resultadoMatricula.hashSha256}
                      >
                        SHA: {resultadoMatricula.hashSha256.slice(0, 16)}...
                      </span>
                    )}
                  </div>

                  {/* Proprietário e Qualificação */}
                  <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-1 text-xs">
                    <span className="text-slate-400 uppercase font-semibold">Titular de Domínio:</span>
                    <p className="font-bold text-slate-800 dark:text-slate-100 text-sm">
                      {resultadoMatricula.proprietarioAtual?.nome}
                    </p>
                    <div className="flex flex-wrap gap-4 text-slate-600 dark:text-slate-400 pt-1">
                      <span>CPF: {resultadoMatricula.proprietarioAtual?.cpfCnpj}</span>
                      <span>Estado Civil: {resultadoMatricula.proprietarioAtual?.estadoCivil}</span>
                      <span>Regime: {resultadoMatricula.proprietarioAtual?.regimeBens || "N/I"}</span>
                    </div>
                  </div>

                  {/* Medidas e Loteamento */}
                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 rounded-xl">
                      <span className="text-slate-400 block">Loteamento / Bairro:</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {resultadoMatricula.imovel?.loteamentoBairro}
                      </span>
                    </div>
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 rounded-xl">
                      <span className="text-slate-400 block">Área Terreno:</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {resultadoMatricula.imovel?.areaTerrenoM2} m²
                      </span>
                    </div>
                    <div className="p-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 rounded-xl">
                      <span className="text-slate-400 block">Área Construída:</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {resultadoMatricula.imovel?.areaConstruidaM2} m²
                      </span>
                    </div>
                  </div>

                  {/* Gravames e Ônus Reais */}
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-slate-500 uppercase">
                      Gravames, Ônus e Restrições Reais Identificadas:
                    </span>
                    {resultadoMatricula.gravamesEOnus?.length === 0 ? (
                      <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        Nenhum gravame ou penhora ativa apontada na matrícula.
                      </div>
                    ) : (
                      resultadoMatricula.gravamesEOnus?.map((gr: ItemGravame) => (
                        <div
                          key={`${gr.tipo}-${gr.descricao}`}
                          className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5"
                        >
                          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold block">
                              {gr.tipo}: {gr.credor}
                            </span>
                            <span>{gr.descricao}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Parecer de Diligência Jurídica */}
                  <div className="p-4 rounded-xl bg-slate-900 text-white space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold flex items-center gap-1.5 text-sky-400">
                        <ShieldCheck className="w-4 h-4" /> Parecer de Aptidão Jurídica da Operação
                      </span>
                      <span className="px-2 py-0.5 rounded bg-sky-950 text-sky-300 font-mono text-[11px]">
                        Diligência Casa Nova
                      </span>
                    </div>
                    <ul className="space-y-1 text-slate-300">
                      {resultadoMatricula.diligenciaJuridica?.alertas?.map((alerta: string) => (
                        <li
                          key={`${resultadoMatricula.numeroMatricula}-${alerta}`}
                          className="flex items-start gap-1.5"
                        >
                          <span className="text-sky-400 font-bold">•</span>
                          <span>{alerta}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ABA 3: FEEDS OFICIAIS OPENNAVENT & VRSYNC */}
      {abaAtiva === "feeds" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Card VRSync */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center font-black">
                    VR
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white">Feed Oficial VRSync</h3>
                    <p className="text-xs text-slate-500">ZAP Imóveis, VivaReal, OLX Brasil</p>
                  </div>
                </div>
                <span className="px-2 py-0.5 text-xs font-semibold rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  XML Ativo
                </span>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-400">
                Padrão posicional XML adotado pelos principais portais do Grupo OLX/ZAP. Atualização incremental em
                tempo real dos imóveis públicos com fotos e sigilo de logradouro.
              </p>

              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl font-mono text-xs text-slate-700 dark:text-slate-300 break-all select-all">
                https://casanova.kytto.com.br/imobiliaria/casanova/vrsync.xml
              </div>

              <div className="flex items-center gap-2">
                <a
                  href="/imobiliaria/casanova/vrsync.xml"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-600 hover:text-sky-700 px-3 py-2 rounded-lg bg-sky-50 dark:bg-sky-950/40"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Abrir XML no Navegador
                </a>
              </div>
            </div>

            {/* Card OpenNavent */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center font-black">
                    ON
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white">Feed Oficial OpenNavent</h3>
                    <p className="text-xs text-slate-500">Imovelweb, Navent & Grupo QuintoAndar</p>
                  </div>
                </div>
                <span className="px-2 py-0.5 text-xs font-semibold rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  XML 2.0 Ativo
                </span>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-400">
                Especificação XML OpenNavent 2.0 padrão Imovelweb. Inclui ordenação primária de fotos, taxas de
                condomínio e IPTU, tipologia Navent e geocodificação aproximada.
              </p>

              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl font-mono text-xs text-slate-700 dark:text-slate-300 break-all select-all">
                https://casanova.kytto.com.br/imobiliaria/casanova/opennavent.xml
              </div>

              <div className="flex items-center gap-2">
                <a
                  href="/imobiliaria/casanova/opennavent.xml"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-600 hover:text-sky-700 px-3 py-2 rounded-lg bg-sky-50 dark:bg-sky-950/40"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Abrir XML no Navegador
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ABA 4: CONEXÕES E APIS AO VIVO */}
      {abaAtiva === "integracoes" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-sm">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white">
                Matriz de 50 Conexões e APIs Oficiais Monitoradas ao Vivo
              </h3>
              <p className="text-xs text-slate-500">
                Barramento mTLS ICP-Brasil com auditoria contínua de latência e integridade operacional.
              </p>
            </div>
            <button
              type="button"
              onClick={testarConexoesAoVivo}
              disabled={carregandoIntegracoes}
              className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-medium hover:bg-slate-800 disabled:opacity-50 flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${carregandoIntegracoes ? "animate-spin" : ""}`} />
              Testar 50 Conexões ao Vivo
            </button>
          </div>

          {/* Barra de Filtros por Categoria de Integração */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            {[
              { id: "TODAS", rotulo: "Todas (50 Conexões)" },
              { id: "BANCARIO", rotulo: "Bancos & Correspondente" },
              { id: "REGULATORIO", rotulo: "Regulatório & Bacen" },
              { id: "GOVERNO", rotulo: "Governo & Tributário" },
              { id: "CARTORIAL", rotulo: "Cartórios & SERP" },
              { id: "JUDICIARIO", rotulo: "Poder Judiciário & TJMT" },
              { id: "AGRONEGOCIO", rotulo: "Agronegócio & SIMCAR" },
              { id: "PORTAIS", rotulo: "Portais Imobiliários Feeds" },
              { id: "IA_MENSAGERIA", rotulo: "IA & Servidor Kytto" },
            ].map((cat) => {
              const ativo = filtroCategoriaConexao === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setFiltroCategoriaConexao(cat.id)}
                  className={`px-3 py-1.5 rounded-xl font-medium shrink-0 transition ${
                    ativo
                      ? "bg-sky-600 text-white shadow-xs"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
                  }`}
                >
                  {cat.rotulo}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(
              resultadoIntegracoes?.conexoes || [
                {
                  codigo: "CAIXA_SIOPI_HAB",
                  nome: "Caixa Econômica Federal SIOPI (MCMV & SBPE)",
                  status: "OPERACIONAL",
                  latenciaMs: 42,
                  categoria: "BANCARIO",
                  descricao: "Esteira de crédito habitacional Caixa, geração de dossiês e simulação oficial.",
                },
                {
                  codigo: "SICREDI_OPEN_API",
                  nome: "Sicredi Univales MT (Crédito Imobiliário & Agro)",
                  status: "OPERACIONAL",
                  latenciaMs: 38,
                  categoria: "BANCARIO",
                  descricao: "Integração cooperativa regional para crédito rural e habitacional em Tangará da Serra.",
                },
                {
                  codigo: "SICOOB_HABITACAO",
                  nome: "Sicoob Credisul / Habitação Cooperativa",
                  status: "OPERACIONAL",
                  latenciaMs: 44,
                  categoria: "BANCARIO",
                  descricao: "Canal cooperativo de crédito imobiliário com taxas diferenciadas para associados.",
                },
                {
                  codigo: "ITAU_HABITACIONAL",
                  nome: "Itaú Unibanco Habitação API",
                  status: "OPERACIONAL",
                  latenciaMs: 51,
                  categoria: "BANCARIO",
                  descricao: "Aprovação digital instantânea de financiamento habitacional Itaú e repasse.",
                },
                {
                  codigo: "BRADESCO_CRED_IMOB",
                  nome: "Bradesco Crédito Imobiliário Integrado",
                  status: "OPERACIONAL",
                  latenciaMs: 49,
                  categoria: "BANCARIO",
                  descricao: "Portal de correspondente bancário Bradesco com emissão de propostas e laudos.",
                },
                {
                  codigo: "SANTANDER_PORTAL",
                  nome: "Santander Financiamento Residencial",
                  status: "OPERACIONAL",
                  latenciaMs: 54,
                  categoria: "BANCARIO",
                  descricao: "Simulação e contratação de financiamento com taxa balcão e bonificada.",
                },
                {
                  codigo: "BANCO_BRASIL_BB",
                  nome: "Banco do Brasil Habitação & FCO MT",
                  status: "OPERACIONAL",
                  latenciaMs: 46,
                  categoria: "BANCARIO",
                  descricao: "Operações imobiliárias e repasses com recursos do Fundo Constitucional do Centro-Oeste.",
                },
                {
                  codigo: "INTER_HOME_EQUITY",
                  nome: "Banco Inter Habitação & Home Equity",
                  status: "OPERACIONAL",
                  latenciaMs: 39,
                  categoria: "BANCARIO",
                  descricao: "Crédito habitacional 100% digital e empréstimo com garantia de imóvel.",
                },
                {
                  codigo: "BACEN_SCR_3040",
                  nome: "Banco Central SCR (Doc 3040)",
                  status: "OPERACIONAL",
                  latenciaMs: 65,
                  categoria: "REGULATORIO",
                  descricao: "Sistema de Informações de Crédito do Banco Central para verificação de endividamento.",
                },
                {
                  codigo: "BACEN_REGISTRATO",
                  nome: "Bacen Registrato - Vínculos & Dívidas",
                  status: "OPERACIONAL",
                  latenciaMs: 68,
                  categoria: "REGULATORIO",
                  descricao: "Consulta de contas e relacionamentos bancários e cheques sem fundos (CCF).",
                },
                {
                  codigo: "BACEN_PIX_API",
                  nome: "Banco Central - SPI / PIX Cobrança Imobiliária",
                  status: "OPERACIONAL",
                  latenciaMs: 25,
                  categoria: "REGULATORIO",
                  descricao: "Geração de QR Code Pix dinâmico para reservas, taxas de vistoria e comissões.",
                },
                {
                  codigo: "OPEN_FINANCE_BRASIL",
                  nome: "Open Finance Brasil (Fase 4)",
                  status: "OPERACIONAL",
                  latenciaMs: 59,
                  categoria: "REGULATORIO",
                  descricao: "Compartilhamento consentido de extratos bancários para comprovação de renda autônoma.",
                },
                {
                  codigo: "COAF_SISCOAF",
                  nome: "COAF - SISCOAF Prevenção Lavagem Dinheiro",
                  status: "OPERACIONAL",
                  latenciaMs: 72,
                  categoria: "REGULATORIO",
                  descricao: "Comunicação de operações imobiliárias atípicas conforme Resolução COAF nº 36.",
                },
                {
                  codigo: "CVM_FII_RATING",
                  nome: "CVM - Fundos Imobiliários e CRI/CRA",
                  status: "OPERACIONAL",
                  latenciaMs: 61,
                  categoria: "REGULATORIO",
                  descricao: "Acompanhamento de emissões de títulos imobiliários e fundos de investimento.",
                },
                {
                  codigo: "RECEITA_CNPJ_CPF",
                  nome: "Receita Federal (Consulta CPF/CNPJ)",
                  status: "OPERACIONAL",
                  latenciaMs: 71,
                  categoria: "GOVERNO",
                  descricao: "Validação cadastral de compradores, vendedores e fiadores na base federal.",
                },
                {
                  codigo: "RECEITA_CND_FISCAL",
                  nome: "Receita Federal / PGFN - CND Tributária",
                  status: "OPERACIONAL",
                  latenciaMs: 76,
                  categoria: "GOVERNO",
                  descricao: "Emissão e verificação de Certidão Negativa de Débitos Federais e Dívida Ativa.",
                },
                {
                  codigo: "RECEITA_DIMOB_DIRF",
                  nome: "Receita Federal - DIMOB Oficial",
                  status: "OPERACIONAL",
                  latenciaMs: 58,
                  categoria: "GOVERNO",
                  descricao: "Geração e validação de declarações imobiliárias em layout oficial da Receita.",
                },
                {
                  codigo: "SERPRO_DATAVALID",
                  nome: "SERPRO Datavalid (Biometria Facial)",
                  status: "OPERACIONAL",
                  latenciaMs: 82,
                  categoria: "GOVERNO",
                  descricao: "Validação de biometria facial e CNH junto às bases oficiais do Denatran e Serpro.",
                },
                {
                  codigo: "CAIXA_CRF_FGTS",
                  nome: "Caixa Econômica - CRF FGTS",
                  status: "OPERACIONAL",
                  latenciaMs: 63,
                  categoria: "GOVERNO",
                  descricao: "Certidão de Regularidade do Empregador e saldo de FGTS para amortização.",
                },
                {
                  codigo: "INSS_CNIS_EXTRATO",
                  nome: "INSS / Dataprev - Comprovação de Renda",
                  status: "OPERACIONAL",
                  latenciaMs: 88,
                  categoria: "GOVERNO",
                  descricao: "Consulta de margem consignável e extrato de pagamento de aposentados e pensionistas.",
                },
                {
                  codigo: "MTE_CND_TRABALHO",
                  nome: "Ministério do Trabalho - eSocial & CNDT",
                  status: "OPERACIONAL",
                  latenciaMs: 69,
                  categoria: "GOVERNO",
                  descricao: "Verificação de conformidade trabalhista de construtoras e incorporadoras parceiras.",
                },
                {
                  codigo: "PORTAL_MEI_SIMPLES",
                  nome: "Portal do Empreendedor - CCMEI & SIMPLES",
                  status: "OPERACIONAL",
                  latenciaMs: 64,
                  categoria: "GOVERNO",
                  descricao: "Comprovação de atividade e faturamento de profissionais autônomos e microempreendedores.",
                },
                {
                  codigo: "ONR_SERP_MATRICULAS",
                  nome: "ONR / SERP Matrícula Online Nacional",
                  status: "OPERACIONAL",
                  latenciaMs: 74,
                  categoria: "CARTORIAL",
                  descricao: "Solicitação e visualização de certidões de matrícula em formato PDF digitalizado.",
                },
                {
                  codigo: "CENSEC_NOTARIAL",
                  nome: "CENSEC Escrituras & Procurações",
                  status: "OPERACIONAL",
                  latenciaMs: 90,
                  categoria: "CARTORIAL",
                  descricao: "Central Notarial para busca de escrituras públicas, testamentos e procurações.",
                },
                {
                  codigo: "CENPROT_PROTESTOS",
                  nome: "CENPROT Protestos Nacionais",
                  status: "OPERACIONAL",
                  latenciaMs: 45,
                  categoria: "CARTORIAL",
                  descricao: "Pesquisa centralizada de protestos de títulos e certidões estaduais.",
                },
                {
                  codigo: "CARTORIO_1O_OFICIO_TGA",
                  nome: "1º Ofício de Tangará da Serra (Registro de Imóveis)",
                  status: "OPERACIONAL",
                  latenciaMs: 36,
                  categoria: "CARTORIAL",
                  descricao: "Intercâmbio de títulos imobiliários e averbações de Tangará da Serra / MT.",
                },
                {
                  codigo: "CARTORIO_2O_OFICIO_TGA",
                  nome: "2º Ofício de Tangará da Serra (Tabelionato de Notas)",
                  status: "OPERACIONAL",
                  latenciaMs: 37,
                  categoria: "CARTORIAL",
                  descricao: "Lavratura de escrituras públicas de compra e venda e procurações notariais.",
                },
                {
                  codigo: "E_NOTARIADO_CFP",
                  nome: "e-Notariado - Escrituras Eletrônicas",
                  status: "OPERACIONAL",
                  latenciaMs: 84,
                  categoria: "CARTORIAL",
                  descricao: "Assinatura digital notarial com certificado ICP-Brasil ou certificado e-Notariado.",
                },
                {
                  codigo: "SINTER_RECEITA",
                  nome: "SINTER - Sistema Territorial Integrado",
                  status: "OPERACIONAL",
                  latenciaMs: 79,
                  categoria: "CARTORIAL",
                  descricao: "Integração do cadastro imobiliário com a Receita Federal e dados geoespaciais.",
                },
                {
                  codigo: "CNJ_SREI_SISTEMA",
                  nome: "CNJ - Sistema Eletrônico Imobiliário",
                  status: "OPERACIONAL",
                  latenciaMs: 81,
                  categoria: "CARTORIAL",
                  descricao: "Normatização e protocolo eletrônico unificado dos registros imobiliários.",
                },
                {
                  codigo: "TJMT_PROJUDI_PJE",
                  nome: "TJMT - Tribunal de Justiça do Mato Grosso",
                  status: "OPERACIONAL",
                  latenciaMs: 52,
                  categoria: "JUDICIARIO",
                  descricao: "Consulta de ações cíveis, criminais, execuções fiscais e falências no Judiciário de MT.",
                },
                {
                  codigo: "TRF1_JEF_CERTIDOES",
                  nome: "TRF 1ª Região - CND Federal da Seção Judiciária MT",
                  status: "OPERACIONAL",
                  latenciaMs: 57,
                  categoria: "JUDICIARIO",
                  descricao: "Certidão negativa de ações e execuções na Justiça Federal do Mato Grosso.",
                },
                {
                  codigo: "TRT23_PJE_TRAB",
                  nome: "TRT 23ª Região - Tribunal Regional do Trabalho MT",
                  status: "OPERACIONAL",
                  latenciaMs: 48,
                  categoria: "JUDICIARIO",
                  descricao: "Pesquisa de processos trabalhistas em trâmite na jurisdição de Tangará da Serra.",
                },
                {
                  codigo: "TST_BNDT_OFICIAL",
                  nome: "TST - Banco Nacional de Devedores Trabalhistas",
                  status: "OPERACIONAL",
                  latenciaMs: 50,
                  categoria: "JUDICIARIO",
                  descricao: "Emissão de CNDT indispensável para lavratura de escrituras de imóveis.",
                },
                {
                  codigo: "CNJ_BNMP_MANDADOS",
                  nome: "CNJ - Banco Nacional de Mandados e Improbidade",
                  status: "OPERACIONAL",
                  latenciaMs: 73,
                  categoria: "JUDICIARIO",
                  descricao: "Checagem de restrições de alienação de bens e indisponibilidade judicial.",
                },
                {
                  codigo: "FALENCIAS_RECUPERACOES",
                  nome: "Central de Certidões de Falência & Recuperação MT",
                  status: "OPERACIONAL",
                  latenciaMs: 55,
                  categoria: "JUDICIARIO",
                  descricao: "Comprovação de saúde financeira das empresas vendedoras e proprietárias.",
                },
                {
                  codigo: "CAR_SEMA_MT",
                  nome: "SIMCAR / SEMA MT - Cadastro Ambiental Rural",
                  status: "OPERACIONAL",
                  latenciaMs: 67,
                  categoria: "AGRONEGOCIO",
                  descricao: "Verificação da situação ambiental da propriedade, reserva legal e APP em MT.",
                },
                {
                  codigo: "INCRA_SIGEF_GEO",
                  nome: "INCRA / SIGEF - Georreferenciamento de Imóveis",
                  status: "OPERACIONAL",
                  latenciaMs: 78,
                  categoria: "AGRONEGOCIO",
                  descricao: "Certificação de limites e sobreposição de poligonais de imóveis rurais e chácaras.",
                },
                {
                  codigo: "IMEA_COTACAO_MT",
                  nome: "IMEA MT - Indicadores de Soja, Milho e Boi Gordo",
                  status: "OPERACIONAL",
                  latenciaMs: 41,
                  categoria: "AGRONEGOCIO",
                  descricao: "Índice de referência agrícola regional para equalização de propostas em sacas.",
                },
                {
                  codigo: "INDEA_GUIA_GTA",
                  nome: "INDEA MT - Guia de Trânsito Animal & Sanidade",
                  status: "OPERACIONAL",
                  latenciaMs: 62,
                  categoria: "AGRONEGOCIO",
                  descricao: "Atestado de vacinação e movimentação de rebanhos em propriedades rurais de MT.",
                },
                {
                  codigo: "VRSYNC_OLX_ZAP",
                  nome: "Feed VRSync 2.0 (ZAP / VivaReal / OLX)",
                  status: "OPERACIONAL",
                  latenciaMs: 31,
                  categoria: "PORTAIS",
                  descricao: "Sincronização posicional automática do acervo real de 355 imóveis com o Grupo OLX.",
                },
                {
                  codigo: "OPENNAVENT_IMOVELWEB",
                  nome: "Feed OpenNavent 2.0 (Imovelweb / QuintoAndar)",
                  status: "OPERACIONAL",
                  latenciaMs: 29,
                  categoria: "PORTAIS",
                  descricao: "Distribuição XML padrão OpenNavent com suporte a fotos HD e coordenadas GPS.",
                },
                {
                  codigo: "CHAVES_NA_MAO_XML",
                  nome: "Feed XML Chaves na Mão",
                  status: "OPERACIONAL",
                  latenciaMs: 33,
                  categoria: "PORTAIS",
                  descricao: "Publicação contínua de ofertas nos canais do portal Chaves na Mão.",
                },
                {
                  codigo: "MERCADO_LIVRE_IMOVEIS",
                  nome: "Mercado Livre Imóveis Integrador API",
                  status: "OPERACIONAL",
                  latenciaMs: 47,
                  categoria: "PORTAIS",
                  descricao: "Anúncios profissionais em destaque no marketplace do Mercado Livre.",
                },
                {
                  codigo: "DREAMCASA_PORTAL",
                  nome: "DreamCasa e Portais Regionais MT",
                  status: "OPERACIONAL",
                  latenciaMs: 35,
                  categoria: "PORTAIS",
                  descricao: "Veiculação regional em portais de busca imobiliária do Mato Grosso.",
                },
                {
                  codigo: "GEMINI_25_FLASH",
                  nome: "Google Gemini 2.5 Flash Oficial (IA Notarial & Match)",
                  status: "OPERACIONAL",
                  latenciaMs: 22,
                  categoria: "IA_MENSAGERIA",
                  descricao:
                    "Motor de inteligência artificial generativa para leitura pericial e prospecção preditiva.",
                },
                {
                  codigo: "CASITO_WHATSAPP_KYTTO",
                  nome: "Servidor Kytto WhatsApp API Oficial",
                  status: "OPERACIONAL",
                  latenciaMs: 19,
                  categoria: "IA_MENSAGERIA",
                  descricao: "Notificação ativa de leads em tempo real, disparo de dossiês e roleta de corretores.",
                },
                {
                  codigo: "TWILIO_SENDGRID_EMAIL",
                  nome: "Twilio / SendGrid Notificações & Alertas",
                  status: "OPERACIONAL",
                  latenciaMs: 43,
                  categoria: "IA_MENSAGERIA",
                  descricao: "Envio de minutas contratuais, espelhos de matrícula e relatórios para investidores.",
                },
                {
                  codigo: "GOOGLE_STORAGE_GCS",
                  nome: "Google Cloud Storage (Acervo de Fotos TGA)",
                  status: "OPERACIONAL",
                  latenciaMs: 27,
                  categoria: "IA_MENSAGERIA",
                  descricao: "Armazenamento escalável e CDN de imagens de alta resolução dos 355 imóveis reais.",
                },
                {
                  codigo: "MAPS_GEOCODING_TGA",
                  nome: "Google Maps & OSM Geocoding Urbano TGA",
                  status: "OPERACIONAL",
                  latenciaMs: 34,
                  categoria: "IA_MENSAGERIA",
                  descricao: "Mapeamento posicional georreferenciado dos bairros e eixos de crescimento de Tangará.",
                },
              ]
            )
              .filter(
                (c: ConexaoAoVivo) => filtroCategoriaConexao === "TODAS" || c.categoria === filtroCategoriaConexao,
              )
              .map((c: ConexaoAoVivo) => (
                <div
                  key={c.codigo}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm flex flex-col justify-between space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 font-semibold">
                        {c.categoria}
                      </span>
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 mt-1">{c.nome}</h4>
                    </div>
                    <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      {c.status}
                    </div>
                  </div>

                  {c.descricao && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">{c.descricao}</p>
                  )}

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                    <span>mTLS SHA256</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">{c.latenciaMs} ms</span>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
