import {
  AlertTriangle,
  Building2,
  Camera,
  CheckCircle2,
  Copy,
  DollarSign,
  Download,
  Edit3,
  FileText,
  Filter,
  Flame,
  Handshake,
  Home,
  MapPin,
  MessageSquare,
  Percent,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Search,
  SearchCheck,
  Share2,
  Sparkles,
  Target,
  Trash2,
  TrendingDown,
  Upload,
  User,
  X,
} from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { lerTokenPainel } from "../lib/api";

function cabecalhosAutenticados(json = false): Record<string, string> {
  const token = lerTokenPainel();
  return {
    ...(json ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export interface CorretorParceiro {
  id: string;
  nome: string;
  creci: string;
  telefone: string;
  email: string;
  imobiliaria?: string;
  cidade: string;
  chavePix: string;
  taxaSplitPadrao: number;
  imoveisEmParceria: number;
  vendasFechadas: number;
  status: "ativo" | "pendente_aprovacao" | "inativo";
  avatarUrl?: string;
  cadastradoEm?: string;
}

export interface OportunidadeParticularIa {
  id: string;
  tipoOperacao: "venda" | "locacao";
  titulo: string;
  tipoImovel: string;
  bairro: string;
  cidade: string;
  enderecoAproximado?: string;
  valorAnunciado: number;
  valorMedioMercadoRegiao: number;
  percentualDesagio: number;
  economiaEstimadaComprador: number;
  contatoParticularNome: string;
  contatoParticularTelefone: string;
  contatoParticularOrigem:
    | "Placa no Local"
    | "Facebook Marketplace"
    | "OLX Particular"
    | "Indicação Local"
    | "Grupo WhatsApp TGA";
  dataIdentificacao: string;
  diasNoMercado: number;
  urgenciaDetectada: "alta" | "media" | "baixa";
  motivoUrgencia: string;
  scoreIntermediacaoIa: number;
  potencialHonorarios: number;
  areaM2: number;
  quartos: number;
  suites: number;
  vagas: number;
  fotos: string[];
  fotoCapa: string;
  analiseIa: {
    motivoOportunidade: string;
    porQueIntermediar: string;
    riscoParticular: string;
    propostaValorCasaNova: string;
  };
  roteiroAbordagemIa: {
    assunto: string;
    scriptWhatsApp: string;
    scriptLigacao: string;
    argumentosChave: string[];
  };
  status: "disponivel" | "em_contato" | "captado" | "descartado";
  captadoEm?: string;
  imovelParceriaId?: string;
}

export interface ImovelCompartilhadoParceria {
  id: string;
  imovelCodigo: string;
  titulo: string;
  tipo?: string;
  finalidade?: "venda" | "locacao";
  bairro?: string;
  cidade?: string;
  endereco?: string;
  valor: number;
  percentualComissaoTotal?: number;
  comissaoTotal: number;
  splitCaptadorPct: number;
  splitVendedorPct: number;
  valorSplitCaptador?: number;
  valorSplitVendedor?: number;
  corretorCaptador: string;
  corretorParceiroVendedor?: string;
  fotos?: string[];
  fotoCapa?: string;
  descricao?: string;
  regrasParceria?: string;
  caracteristicas?: string[];
  areaM2?: number;
  quartos?: number;
  suites?: number;
  banheiros?: number;
  vagas?: number;
  status: "disponivel" | "proposta_em_analise" | "reservado_parceria" | "vendido_em_parceria" | "inativo";
  dataLiberacao: string;
  atualizadoEm?: string;
}

interface MetricasParcerias {
  totalImoveis: number;
  vgvTotalEmParceria: number;
  comissaoTotalPotencial: number;
  totalCorretoresHomologados: number;
  vendasFechadas: number;
}

const FOTOS_SUGERIDAS_TANGARA = [
  { url: "/videos/fachada_sobrado.jpg", rotulo: "Sobrado Contemporâneo (Buritis)" },
  { url: "/videos/fachada_fabiano.jpg", rotulo: "Casa Térrea com Piscina (Tarumã)" },
  { url: "/videos/fachada_patricia.jpg", rotulo: "Apartamento com Varanda (Centro)" },
  { url: "/videos/fachada_leopastel.jpg", rotulo: "Lote / Terreno Plano (Tarumã II)" },
];

export function ParceriasImobiliarias() {
  const [corretores, setCorretores] = useState<CorretorParceiro[]>([]);
  const [imoveis, setImoveis] = useState<ImovelCompartilhadoParceria[]>([]);
  const [metricas, setMetricas] = useState<MetricasParcerias>({
    totalImoveis: 0,
    vgvTotalEmParceria: 0,
    comissaoTotalPotencial: 0,
    totalCorretoresHomologados: 0,
    vendasFechadas: 0,
  });

  const [abaAtiva, setAbaAtiva] = useState<"imoveis" | "oportunidades_ia" | "corretores" | "termo" | "calculadora">(
    "imoveis",
  );

  // Estados do Motor de Oportunidades com IA
  const [oportunidadesIa, setOportunidadesIa] = useState<OportunidadeParticularIa[]>([]);
  const [metricasIa, setMetricasIa] = useState<{
    totalOportunidades: number;
    totalVenda: number;
    totalLocacao: number;
    vgvTotalVenda: number;
    comissaoTotalEstimada: number;
    desagioMedioPct: number;
    scoreMedioIa: number;
    captadosComSucesso: number;
  }>({
    totalOportunidades: 0,
    totalVenda: 0,
    totalLocacao: 0,
    vgvTotalVenda: 0,
    comissaoTotalEstimada: 0,
    desagioMedioPct: 0,
    scoreMedioIa: 0,
    captadosComSucesso: 0,
  });

  const [filtroOperacaoIa, setFiltroOperacaoIa] = useState<string>("todos");
  const [filtroBairroIa, setFiltroBairroIa] = useState<string>("todos");
  const [filtroUrgenciaIa, setFiltroUrgenciaIa] = useState<string>("todos");
  const [filtroStatusIa, setFiltroStatusIa] = useState<string>("todos");

  // Scanner de URLs e textos particulares
  const [scannerTexto, setScannerTexto] = useState<string>("");
  const [scannerFinalidade, setScannerFinalidade] = useState<"venda" | "locacao">("venda");
  const [scannerBairro, setScannerBairro] = useState<string>("Jardim Tarumã");
  const [scannerCarregando, setScannerCarregando] = useState<boolean>(false);

  // Modal de Roteiro de Abordagem Personalizado (IA)
  const [modalRoteiroAberto, setModalRoteiroAberto] = useState<boolean>(false);
  const [oportunidadeRoteiro, setOportunidadeRoteiro] = useState<OportunidadeParticularIa | null>(null);
  const [tomRoteiro, setTomRoteiro] = useState<"consultivo" | "urgente" | "investidor" | "locacao_garantida">(
    "consultivo",
  );
  const [scriptRoteiroEditado, setScriptRoteiroEditado] = useState<string>("");
  const [copiadoFeedback, setCopiadoFeedback] = useState<boolean>(false);

  const [mensagem, setMensagem] = useState<string>("");
  const [carregando, setCarregando] = useState<boolean>(true);

  // Filtros
  const [termoBusca, setTermoBusca] = useState<string>("");
  const [filtroTipo, setFiltroTipo] = useState<string>("todos");
  const [filtroStatus, setFiltroStatus] = useState<string>("todos");

  // Modais
  const [modalImovelAberto, setModalImovelAberto] = useState<boolean>(false);
  const [imovelEmEdicaoId, setImovelEmEdicaoId] = useState<string | null>(null);

  const [modalCorretorAberto, setModalCorretorAberto] = useState<boolean>(false);
  const [corretorEmEdicaoId, setCorretorEmEdicaoId] = useState<string | null>(null);

  const [modalVisualizarFotos, setModalVisualizarFotos] = useState<{
    aberto: boolean;
    titulo: string;
    fotos: string[];
    indexAtivo: number;
  }>({
    aberto: false,
    titulo: "",
    fotos: [],
    indexAtivo: 0,
  });

  // Estado do formulário de imóvel
  const [formImovel, setFormImovel] = useState<{
    imovelCodigo: string;
    titulo: string;
    tipo: string;
    finalidade: "venda" | "locacao";
    bairro: string;
    cidade: string;
    endereco: string;
    valor: number;
    percentualComissaoTotal: number;
    splitCaptadorPct: number;
    splitVendedorPct: number;
    corretorCaptador: string;
    corretorParceiroVendedor: string;
    fotos: string[];
    fotoCapa: string;
    descricao: string;
    regrasParceria: string;
    caracteristicasTexto: string;
    areaM2: number;
    quartos: number;
    suites: number;
    banheiros: number;
    vagas: number;
    status: "disponivel" | "proposta_em_analise" | "reservado_parceria" | "vendido_em_parceria" | "inativo";
  }>({
    imovelCodigo: "",
    titulo: "",
    tipo: "Casa Térrea",
    finalidade: "venda",
    bairro: "Jardim Tarumã",
    cidade: "Tangará da Serra/MT",
    endereco: "",
    valor: 850000,
    percentualComissaoTotal: 6,
    splitCaptadorPct: 50,
    splitVendedorPct: 50,
    corretorCaptador: "Rodrigo Gonçalves (CRECI J 6949)",
    corretorParceiroVendedor: "",
    fotos: ["/videos/fachada_sobrado.jpg"],
    fotoCapa: "/videos/fachada_sobrado.jpg",
    descricao: "",
    regrasParceria: "Exclusividade Casa Nova. Visitas agendadas com 24h de antecedência acompanhadas pelo captador.",
    caracteristicasTexto: "3 Quartos, 1 Suíte, 2 Vagas, Piscina, Área Gourmet",
    areaM2: 360,
    quartos: 3,
    suites: 1,
    banheiros: 2,
    vagas: 2,
    status: "disponivel",
  });

  // Estado do formulário de corretor parceiro
  const [formCorretor, setFormCorretor] = useState<{
    nome: string;
    creci: string;
    telefone: string;
    email: string;
    imobiliaria: string;
    cidade: string;
    chavePix: string;
    taxaSplitPadrao: number;
    status: "ativo" | "pendente_aprovacao" | "inativo";
  }>({
    nome: "",
    creci: "",
    telefone: "",
    email: "",
    imobiliaria: "",
    cidade: "Tangará da Serra/MT",
    chavePix: "",
    taxaSplitPadrao: 50,
    status: "ativo",
  });

  // Estado de seleção do termo oficial
  const [termoImovelId, setTermoImovelId] = useState<string>("");
  const [termoCorretorId, setTermoCorretorId] = useState<string>("");

  // Estado da calculadora de split
  const [calcValor, setCalcValor] = useState<number>(850000);
  const [calcPctComissao, setCalcPctComissao] = useState<number>(6);
  const [calcSplitCaptador, setCalcSplitCaptador] = useState<number>(50);

  // Carregar dados da API
  const carregarDados = useCallback(async () => {
    setCarregando(true);
    try {
      const res = await fetch("/api/mercado/parcerias", {
        headers: cabecalhosAutenticados(),
      });
      const data = await res.json();
      if (data.ok) {
        setCorretores(data.corretores || []);
        setImoveis(data.imoveisCompartilhados || []);

        // Carregar Oportunidades Particulares com IA
        try {
          const resOp = await fetch("/api/mercado/parcerias/oportunidades-ia", {
            headers: cabecalhosAutenticados(),
          });
          const dataOp = await resOp.json();
          if (dataOp.ok) {
            setOportunidadesIa(dataOp.oportunidades || []);
            if (dataOp.metricas) {
              setMetricasIa(dataOp.metricas);
            }
          }
        } catch (errOp) {
          console.error("Erro ao carregar oportunidades IA:", errOp);
        }
        if (data.metricas) {
          setMetricas(data.metricas);
        } else {
          const vgv = (data.imoveisCompartilhados || []).reduce(
            (acc: number, i: ImovelCompartilhadoParceria) => acc + (i.valor || 0),
            0,
          );
          const comissao = (data.imoveisCompartilhados || []).reduce(
            (acc: number, i: ImovelCompartilhadoParceria) => acc + (i.comissaoTotal || 0),
            0,
          );
          setMetricas({
            totalImoveis: (data.imoveisCompartilhados || []).length,
            vgvTotalEmParceria: vgv,
            comissaoTotalPotencial: comissao,
            totalCorretoresHomologados: (data.corretores || []).length,
            vendasFechadas: (data.corretores || []).reduce(
              (acc: number, c: CorretorParceiro) => acc + (c.vendasFechadas || 0),
              0,
            ),
          });
        }
        if ((data.imoveisCompartilhados || []).length > 0 && !termoImovelId) {
          setTermoImovelId(data.imoveisCompartilhados[0].id);
        }
        if ((data.corretores || []).length > 0 && !termoCorretorId) {
          setTermoCorretorId(data.corretores[0].id);
        }
      }
    } catch (err) {
      console.error("Erro ao carregar parcerias:", err);
    } finally {
      setCarregando(false);
    }
  }, [termoImovelId, termoCorretorId]);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  // Cálculos dinâmicos da comissão no form de imóvel
  const comissaoTotalForm = useMemo(() => {
    return Math.round((formImovel.valor * formImovel.percentualComissaoTotal) / 100);
  }, [formImovel.valor, formImovel.percentualComissaoTotal]);

  const splitCaptadorReaisForm = useMemo(() => {
    return Math.round((comissaoTotalForm * formImovel.splitCaptadorPct) / 100);
  }, [comissaoTotalForm, formImovel.splitCaptadorPct]);

  const splitVendedorReaisForm = useMemo(() => {
    return Math.round((comissaoTotalForm * formImovel.splitVendedorPct) / 100);
  }, [comissaoTotalForm, formImovel.splitVendedorPct]);

  // Imóveis filtrados
  const imoveisFiltrados = useMemo(() => {
    return imoveis.filter((im) => {
      const matchTexto =
        !termoBusca ||
        im.imovelCodigo.toLowerCase().includes(termoBusca.toLowerCase()) ||
        im.titulo.toLowerCase().includes(termoBusca.toLowerCase()) ||
        im.bairro?.toLowerCase().includes(termoBusca.toLowerCase()) ||
        im.tipo?.toLowerCase().includes(termoBusca.toLowerCase());

      const matchTipo = filtroTipo === "todos" || im.tipo === filtroTipo;
      const matchStatus = filtroStatus === "todos" || im.status === filtroStatus;

      return matchTexto && matchTipo && matchStatus;
    });
  }, [imoveis, termoBusca, filtroTipo, filtroStatus]);

  // Abertura de modal de cadastro
  const abrirModalNovoImovel = () => {
    setImovelEmEdicaoId(null);
    setFormImovel({
      imovelCodigo: `CS${Math.floor(1000 + Math.random() * 9000)}`,
      titulo: "",
      tipo: "Casa Térrea",
      finalidade: "venda",
      bairro: "Jardim Tarumã",
      cidade: "Tangará da Serra/MT",
      endereco: "",
      valor: 850000,
      percentualComissaoTotal: 6,
      splitCaptadorPct: 50,
      splitVendedorPct: 50,
      corretorCaptador: "Rodrigo Gonçalves (CRECI J 6949)",
      corretorParceiroVendedor: "",
      fotos: ["/videos/fachada_sobrado.jpg"],
      fotoCapa: "/videos/fachada_sobrado.jpg",
      descricao: "",
      regrasParceria: "Exclusividade Casa Nova. Visitas agendadas com 24h de antecedência acompanhadas pelo captador.",
      caracteristicasTexto: "3 Quartos, 1 Suíte, 2 Vagas, Piscina, Área Gourmet",
      areaM2: 360,
      quartos: 3,
      suites: 1,
      banheiros: 2,
      vagas: 2,
      status: "disponivel",
    });
    setModalImovelAberto(true);
  };

  // Abertura de modal de edição de imóvel
  const abrirModalEditarImovel = (im: ImovelCompartilhadoParceria) => {
    setImovelEmEdicaoId(im.id);
    setFormImovel({
      imovelCodigo: im.imovelCodigo,
      titulo: im.titulo,
      tipo: im.tipo || "Casa Térrea",
      finalidade: im.finalidade || "venda",
      bairro: im.bairro || "Jardim Tarumã",
      cidade: im.cidade || "Tangará da Serra/MT",
      endereco: im.endereco || "",
      valor: im.valor,
      percentualComissaoTotal: im.percentualComissaoTotal || 6,
      splitCaptadorPct: im.splitCaptadorPct || 50,
      splitVendedorPct: im.splitVendedorPct || 50,
      corretorCaptador: im.corretorCaptador,
      corretorParceiroVendedor: im.corretorParceiroVendedor || "",
      fotos: im.fotos && im.fotos.length > 0 ? im.fotos : ["/videos/fachada_sobrado.jpg"],
      fotoCapa: im.fotoCapa || im.fotos?.[0] || "/videos/fachada_sobrado.jpg",
      descricao: im.descricao || "",
      regrasParceria: im.regrasParceria || "",
      caracteristicasTexto: (im.caracteristicas || []).join(", "),
      areaM2: im.areaM2 || 0,
      quartos: im.quartos || 0,
      suites: im.suites || 0,
      banheiros: im.banheiros || 0,
      vagas: im.vagas || 0,
      status: im.status,
    });
    setModalImovelAberto(true);
  };

  // Upload de foto local para o formulário
  const handleUploadFotoInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file) continue;
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result as string;
        setFormImovel((prev) => {
          const novas = [...prev.fotos, base64];
          return {
            ...prev,
            fotos: novas,
            fotoCapa: prev.fotoCapa || base64,
          };
        });
      };
      reader.readAsDataURL(file);
    }
  };

  // Salvar imóvel (Criar ou Atualizar)
  const handleSalvarImovel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formImovel.titulo || !formImovel.imovelCodigo || formImovel.valor <= 0) {
      alert("Por favor, preencha o código, título e valor do imóvel.");
      return;
    }

    const caracteristicas = formImovel.caracteristicasTexto
      .split(",")
      .map((c) => c.trim())
      .filter((c) => c.length > 0);

    const payload = {
      ...formImovel,
      comissaoTotal: comissaoTotalForm,
      valorSplitCaptador: splitCaptadorReaisForm,
      valorSplitVendedor: splitVendedorReaisForm,
      caracteristicas,
    };

    try {
      const url = imovelEmEdicaoId
        ? `/api/mercado/parcerias/imoveis/${imovelEmEdicaoId}`
        : "/api/mercado/parcerias/imoveis";
      const method = imovelEmEdicaoId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.ok) {
        setMensagem(
          imovelEmEdicaoId
            ? `Imóvel ${formImovel.imovelCodigo} atualizado com sucesso na rede de parcerias!`
            : `Imóvel ${formImovel.imovelCodigo} cadastrado com sucesso na rede de parcerias!`,
        );
        setModalImovelAberto(false);
        await carregarDados();
      } else {
        alert(data.erro || "Erro ao salvar imóvel.");
      }
    } catch (err) {
      console.error("Erro ao salvar imóvel:", err);
      alert("Falha na comunicação com o servidor.");
    }
  };

  // Excluir Imóvel da rede
  const handleExcluirImovel = async (id: string, codigo: string) => {
    if (!confirm(`Tem certeza que deseja excluir o imóvel ${codigo} da rede de parcerias?`)) return;

    try {
      const res = await fetch(`/api/mercado/parcerias/imoveis/${id}`, {
        method: "DELETE",
        headers: cabecalhosAutenticados(),
      });
      const data = await res.json();
      if (data.ok) {
        setMensagem(`Imóvel ${codigo} excluído com sucesso da rede de parcerias.`);
        await carregarDados();
      } else {
        alert(data.erro || "Erro ao excluir imóvel.");
      }
    } catch (err) {
      console.error("Erro ao excluir imóvel:", err);
    }
  };

  // Salvar Corretor (Criar ou Atualizar)
  const handleSalvarCorretor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCorretor.nome || !formCorretor.creci) {
      alert("Informe o nome e o número de CRECI do corretor.");
      return;
    }

    try {
      const url = corretorEmEdicaoId
        ? `/api/mercado/parcerias/corretores/${corretorEmEdicaoId}`
        : "/api/mercado/parcerias/corretores";
      const method = corretorEmEdicaoId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify(formCorretor),
      });
      const data = await res.json();
      if (data.ok) {
        setMensagem(
          corretorEmEdicaoId
            ? `Dados do parceiro ${formCorretor.nome} atualizados com sucesso!`
            : `Corretor parceiro ${formCorretor.nome} homologado na rede!`,
        );
        setModalCorretorAberto(false);
        await carregarDados();
      } else {
        alert(data.erro || "Erro ao salvar corretor parceiro.");
      }
    } catch (err) {
      console.error("Erro ao salvar corretor:", err);
    }
  };

  // Handlers do Motor de Oportunidades com IA
  const handleAnalisarAnuncioIa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scannerTexto.trim()) return;
    setScannerCarregando(true);
    try {
      const res = await fetch("/api/mercado/parcerias/oportunidades-ia/analisar-url", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({
          urlOuTexto: scannerTexto,
          finalidade: scannerFinalidade,
          bairro: scannerBairro,
        }),
      });
      const data = await res.json();
      if (data.ok && data.oportunidade) {
        setMensagem(
          `Novo anúncio analisado com sucesso! Score IA: ${data.oportunidade.scoreIntermediacaoIa}/100 com ${data.oportunidade.percentualDesagio}% de deságio.`,
        );
        setScannerTexto("");
        await carregarDados();
      } else {
        alert(data.erro || "Não foi possível analisar o anúncio.");
      }
    } catch (err) {
      console.error("Erro ao analisar anúncio:", err);
      alert("Erro ao conectar com o Motor de IA.");
    } finally {
      setScannerCarregando(false);
    }
  };

  const handleCaptarOportunidade = async (op: OportunidadeParticularIa) => {
    if (!confirm(`Deseja captar o imóvel "${op.titulo}" para a Rede de Co-corretagem com Split 50/50?`)) return;
    try {
      const res = await fetch(`/api/mercado/parcerias/oportunidades-ia/${op.id}/captar`, {
        method: "POST",
        headers: cabecalhosAutenticados(),
      });
      const data = await res.json();
      if (data.ok) {
        setMensagem(data.mensagem || "Imóvel captado e integrado à rede de co-corretagem!");
        await carregarDados();
        setAbaAtiva("imoveis");
      } else {
        alert(data.erro || "Erro ao captar oportunidade.");
      }
    } catch (err) {
      console.error("Erro ao captar oportunidade:", err);
    }
  };

  const handleAlterarStatusOp = async (id: string, status: "disponivel" | "em_contato" | "captado" | "descartado") => {
    try {
      const res = await fetch(`/api/mercado/parcerias/oportunidades-ia/${id}/status`, {
        method: "PUT",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (data.ok) {
        await carregarDados();
      }
    } catch (err) {
      console.error("Erro ao alterar status:", err);
    }
  };

  const abrirModalRoteiro = (op: OportunidadeParticularIa) => {
    setOportunidadeRoteiro(op);
    setTomRoteiro("consultivo");
    setScriptRoteiroEditado(op.roteiroAbordagemIa.scriptWhatsApp);
    setCopiadoFeedback(false);
    setModalRoteiroAberto(true);
  };

  const handleMudarTomRoteiro = async (novoTom: "consultivo" | "urgente" | "investidor" | "locacao_garantida") => {
    setTomRoteiro(novoTom);
    if (!oportunidadeRoteiro) return;
    try {
      const res = await fetch(
        `/api/mercado/parcerias/oportunidades-ia/${oportunidadeRoteiro.id}/roteiro-personalizado`,
        {
          method: "POST",
          headers: cabecalhosAutenticados(true),
          body: JSON.stringify({ tom: novoTom }),
        },
      );
      const data = await res.json();
      if (data.ok && data.scriptWhatsApp) {
        setScriptRoteiroEditado(data.scriptWhatsApp);
      }
    } catch (err) {
      console.error("Erro ao gerar roteiro:", err);
    }
  };

  // Excluir Corretor Parceiro
  const handleExcluirCorretor = async (id: string, nome: string) => {
    if (!confirm(`Deseja remover o corretor parceiro ${nome} da rede homologada?`)) return;

    try {
      const res = await fetch(`/api/mercado/parcerias/corretores/${id}`, {
        method: "DELETE",
        headers: cabecalhosAutenticados(),
      });
      const data = await res.json();
      if (data.ok) {
        setMensagem(`Parceiro ${nome} removido da rede.`);
        await carregarDados();
      } else {
        alert(data.erro || "Erro ao excluir corretor.");
      }
    } catch (err) {
      console.error("Erro ao excluir corretor:", err);
    }
  };

  // Dados do termo selecionado
  const imovelTermoSelecionado = useMemo(() => {
    return imoveis.find((i) => i.id === termoImovelId) || imoveis[0];
  }, [imoveis, termoImovelId]);

  const corretorTermoSelecionado = useMemo(() => {
    return corretores.find((c) => c.id === termoCorretorId) || corretores[0];
  }, [corretores, termoCorretorId]);

  return (
    <div style={{ padding: "24px", maxWidth: "1360px", margin: "0 auto", color: "#0f172a", fontFamily: "sans-serif" }}>
      {/* Cabeçalho de Destaque com KPIs em Tempo Real */}
      <div
        style={{
          background: "linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)",
          color: "#ffffff",
          borderRadius: "16px",
          padding: "28px",
          marginBottom: "24px",
          boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.2)",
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
                  background: "rgba(56, 189, 248, 0.2)",
                  color: "#38bdf8",
                  padding: "4px 12px",
                  borderRadius: "999px",
                  fontSize: "12px",
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Handshake size={14} /> REDE OFICIAL DE CO-CORRETAGEM • ART. 728 DO CÓDIGO CIVIL
              </span>
            </div>
            <h1 style={{ fontSize: "28px", fontWeight: 800, margin: 0, color: "#ffffff" }}>
              Gestão de Parcerias & Co-corretagem Imobiliária
            </h1>
            <p style={{ color: "#cbd5e1", marginTop: "6px", marginBottom: 0, fontSize: "14px", maxWidth: "750px" }}>
              Compartilhamento regulamentado de carteira, divisão transparente de comissões (split 50/50), emissão de
              termos legais com assinatura digital e kit de divulgação para corretores parceiros em Tangará da Serra/MT.
            </p>
          </div>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={abrirModalNovoImovel}
              style={{
                padding: "10px 18px",
                background: "#2563eb",
                color: "#ffffff",
                border: "none",
                borderRadius: "8px",
                fontWeight: 700,
                fontSize: "13px",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                boxShadow: "0 4px 12px rgba(37, 99, 235, 0.3)",
              }}
            >
              <Plus size={16} /> Cadastrar Imóvel em Parceria
            </button>
            <button
              type="button"
              onClick={() => {
                setCorretorEmEdicaoId(null);
                setFormCorretor({
                  nome: "",
                  creci: "",
                  telefone: "",
                  email: "",
                  imobiliaria: "",
                  cidade: "Tangará da Serra/MT",
                  chavePix: "",
                  taxaSplitPadrao: 50,
                  status: "ativo",
                });
                setModalCorretorAberto(true);
              }}
              style={{
                padding: "10px 18px",
                background: "rgba(255, 255, 255, 0.15)",
                color: "#ffffff",
                border: "1px solid rgba(255, 255, 255, 0.3)",
                borderRadius: "8px",
                fontWeight: 600,
                fontSize: "13px",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <User size={16} /> Novo Corretor Parceiro
            </button>
          </div>
        </div>

        {/* Grade de KPIs */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "16px",
            marginTop: "24px",
            paddingTop: "20px",
            borderTop: "1px solid rgba(255, 255, 255, 0.15)",
          }}
        >
          <div style={{ background: "rgba(255, 255, 255, 0.08)", padding: "14px", borderRadius: "10px" }}>
            <div style={{ fontSize: "12px", color: "#94a3b8", display: "flex", alignItems: "center", gap: "6px" }}>
              <Building2 size={14} /> VGV Total em Parceria
            </div>
            <div style={{ fontSize: "22px", fontWeight: 800, color: "#38bdf8", marginTop: "4px" }}>
              R$ {metricas.vgvTotalEmParceria.toLocaleString("pt-BR")},00
            </div>
            <div style={{ fontSize: "11px", color: "#cbd5e1", marginTop: "2px" }}>
              {metricas.totalImoveis} imóveis disponíveis
            </div>
          </div>

          <div style={{ background: "rgba(255, 255, 255, 0.08)", padding: "14px", borderRadius: "10px" }}>
            <div style={{ fontSize: "12px", color: "#94a3b8", display: "flex", alignItems: "center", gap: "6px" }}>
              <DollarSign size={14} /> Comissões em Aberto
            </div>
            <div style={{ fontSize: "22px", fontWeight: 800, color: "#4ade80", marginTop: "4px" }}>
              R$ {metricas.comissaoTotalPotencial.toLocaleString("pt-BR")},00
            </div>
            <div style={{ fontSize: "11px", color: "#cbd5e1", marginTop: "2px" }}>Média de 6% sobre os negócios</div>
          </div>

          <div style={{ background: "rgba(255, 255, 255, 0.08)", padding: "14px", borderRadius: "10px" }}>
            <div style={{ fontSize: "12px", color: "#94a3b8", display: "flex", alignItems: "center", gap: "6px" }}>
              <Percent size={14} /> Split Padrão Homologado
            </div>
            <div style={{ fontSize: "22px", fontWeight: 800, color: "#facc15", marginTop: "4px" }}>50% / 50%</div>
            <div style={{ fontSize: "11px", color: "#cbd5e1", marginTop: "2px" }}>Captador × Vendedor</div>
          </div>

          <div style={{ background: "rgba(255, 255, 255, 0.08)", padding: "14px", borderRadius: "10px" }}>
            <div style={{ fontSize: "12px", color: "#94a3b8", display: "flex", alignItems: "center", gap: "6px" }}>
              <Handshake size={14} /> Parceiros Homologados
            </div>
            <div style={{ fontSize: "22px", fontWeight: 800, color: "#e2e8f0", marginTop: "4px" }}>
              {metricas.totalCorretoresHomologados}
            </div>
            <div style={{ fontSize: "11px", color: "#cbd5e1", marginTop: "2px" }}>
              {metricas.vendasFechadas} fechamentos realizados
            </div>
          </div>
        </div>
      </div>

      {/* Alerta de Feedback */}
      {mensagem && (
        <div
          style={{
            background: "#ecfdf5",
            border: "1px solid #a7f3d0",
            color: "#065f46",
            padding: "14px 18px",
            borderRadius: "10px",
            marginBottom: "20px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <CheckCircle2 size={20} style={{ color: "#059669" }} />
            <span style={{ fontWeight: 600, fontSize: "14px" }}>{mensagem}</span>
          </div>
          <button
            type="button"
            onClick={() => setMensagem("")}
            style={{ background: "none", border: "none", color: "#065f46", cursor: "pointer" }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Navegação por Abas */}
      <div
        style={{
          display: "flex",
          gap: "8px",
          borderBottom: "2px solid #e2e8f0",
          marginBottom: "24px",
          overflowX: "auto",
        }}
      >
        <button
          type="button"
          onClick={() => setAbaAtiva("oportunidades_ia")}
          style={{
            padding: "12px 20px",
            border: "none",
            borderBottom: abaAtiva === "oportunidades_ia" ? "3px solid #7c3aed" : "3px solid transparent",
            background: abaAtiva === "oportunidades_ia" ? "#f5f3ff" : "none",
            borderRadius: "8px 8px 0 0",
            fontWeight: abaAtiva === "oportunidades_ia" ? 700 : 500,
            color: abaAtiva === "oportunidades_ia" ? "#7c3aed" : "#64748b",
            fontSize: "14px",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            marginBottom: "-2px",
          }}
        >
          <Sparkles size={16} style={{ color: "#7c3aed" }} /> Radar de Oportunidades Particulares (IA)
          <span
            style={{
              background: "#7c3aed",
              color: "#ffffff",
              fontSize: "11px",
              padding: "2px 8px",
              borderRadius: "999px",
              fontWeight: 700,
            }}
          >
            {oportunidadesIa.length}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("imoveis")}
          style={{
            padding: "12px 20px",
            border: "none",
            borderBottom: abaAtiva === "imoveis" ? "3px solid #2563eb" : "3px solid transparent",
            background: "none",
            fontWeight: abaAtiva === "imoveis" ? 700 : 500,
            color: abaAtiva === "imoveis" ? "#2563eb" : "#64748b",
            fontSize: "14px",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            marginBottom: "-2px",
          }}
        >
          <Home size={16} /> Imóveis em Co-corretagem ({imoveis.length})
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("corretores")}
          style={{
            padding: "12px 20px",
            border: "none",
            borderBottom: abaAtiva === "corretores" ? "3px solid #2563eb" : "3px solid transparent",
            background: "none",
            fontWeight: abaAtiva === "corretores" ? 700 : 500,
            color: abaAtiva === "corretores" ? "#2563eb" : "#64748b",
            fontSize: "14px",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            marginBottom: "-2px",
          }}
        >
          <User size={16} /> Rede de Corretores ({corretores.length})
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("termo")}
          style={{
            padding: "12px 20px",
            border: "none",
            borderBottom: abaAtiva === "termo" ? "3px solid #2563eb" : "3px solid transparent",
            background: "none",
            fontWeight: abaAtiva === "termo" ? 700 : 500,
            color: abaAtiva === "termo" ? "#2563eb" : "#64748b",
            fontSize: "14px",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            marginBottom: "-2px",
          }}
        >
          <FileText size={16} /> Termo Oficial de Co-corretagem (Art. 728 CC)
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("calculadora")}
          style={{
            padding: "12px 20px",
            border: "none",
            borderBottom: abaAtiva === "calculadora" ? "3px solid #2563eb" : "3px solid transparent",
            background: "none",
            fontWeight: abaAtiva === "calculadora" ? 700 : 500,
            color: abaAtiva === "calculadora" ? "#2563eb" : "#64748b",
            fontSize: "14px",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            marginBottom: "-2px",
          }}
        >
          <Percent size={16} /> Simulador de Split & Honorários
        </button>
      </div>

      {/* ABA 1: IMÓVEIS EM CO-CORRETAGEM */}
      {abaAtiva === "imoveis" && (
        <div>
          {/* Barra de Filtros e Busca */}
          <div
            style={{
              background: "#ffffff",
              padding: "16px",
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
              marginBottom: "20px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <div style={{ display: "flex", gap: "10px", flex: 1, minWidth: "280px", alignItems: "center" }}>
              <div style={{ position: "relative", width: "100%" }}>
                <Search size={16} style={{ position: "absolute", left: "12px", top: "11px", color: "#94a3b8" }} />
                <input
                  type="text"
                  value={termoBusca}
                  onChange={(e) => setTermoBusca(e.target.value)}
                  placeholder="Buscar por código (CS1042), título, bairro..."
                  style={{
                    width: "100%",
                    padding: "9px 12px 9px 36px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    boxSizing: "border-box",
                  }}
                />
              </div>
            </div>

            <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <Filter size={14} style={{ color: "#64748b" }} />
                <select
                  value={filtroTipo}
                  onChange={(e) => setFiltroTipo(e.target.value)}
                  style={{
                    padding: "8px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    background: "#ffffff",
                    color: "#334155",
                  }}
                >
                  <option value="todos">Todos os Tipos</option>
                  <option value="Casa Térrea">Casa Térrea</option>
                  <option value="Sobrado">Sobrado</option>
                  <option value="Apartamento">Apartamento</option>
                  <option value="Terreno/Lote">Terreno/Lote</option>
                  <option value="Comercial">Comercial</option>
                </select>
              </div>

              <select
                value={filtroStatus}
                onChange={(e) => setFiltroStatus(e.target.value)}
                style={{
                  padding: "8px 12px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  background: "#ffffff",
                  color: "#334155",
                }}
              >
                <option value="todos">Todos os Status</option>
                <option value="disponivel">Disponível para Parceria</option>
                <option value="proposta_em_analise">Proposta em Análise</option>
                <option value="reservado_parceria">Reservado</option>
                <option value="vendido_em_parceria">Vendido em Parceria</option>
              </select>
            </div>
          </div>

          {carregando ? (
            <div style={{ padding: "40px", textAlign: "center", color: "#64748b" }}>
              Carregando carteira de co-corretagem...
            </div>
          ) : imoveisFiltrados.length === 0 ? (
            <div
              style={{
                background: "#ffffff",
                padding: "48px 24px",
                borderRadius: "12px",
                border: "1px dashed #cbd5e1",
                textAlign: "center",
              }}
            >
              <AlertTriangle size={36} style={{ color: "#f59e0b", margin: "0 auto 12px" }} />
              <h3 style={{ fontSize: "16px", fontWeight: 700, margin: "0 0 6px" }}>Nenhum imóvel encontrado</h3>
              <p style={{ color: "#64748b", fontSize: "13px", margin: "0 0 16px" }}>
                Ajuste os filtros de busca ou cadastre um novo imóvel para co-corretagem.
              </p>
              <button
                type="button"
                onClick={abrirModalNovoImovel}
                style={{
                  padding: "8px 16px",
                  background: "#2563eb",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "6px",
                  fontWeight: 600,
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                + Cadastrar Novo Imóvel
              </button>
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(380px, 1fr))",
                gap: "20px",
              }}
            >
              {imoveisFiltrados.map((im) => {
                const fotoPrincipal = im.fotoCapa || im.fotos?.[0] || "/videos/fachada_sobrado.jpg";
                const totalFotos = im.fotos?.length || 1;

                return (
                  <div
                    key={im.id}
                    style={{
                      background: "#ffffff",
                      borderRadius: "14px",
                      border: "1px solid #e2e8f0",
                      overflow: "hidden",
                      boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)",
                      display: "flex",
                      flexDirection: "column",
                      transition: "transform 0.15s ease",
                    }}
                  >
                    {/* Imagem de Capa com Badges */}
                    <div style={{ position: "relative", height: "200px", width: "100%", background: "#0f172a" }}>
                      <img
                        src={fotoPrincipal}
                        alt={im.titulo}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = "/videos/fachada_sobrado.jpg";
                        }}
                      />

                      <div
                        style={{
                          position: "absolute",
                          top: "10px",
                          left: "10px",
                          display: "flex",
                          gap: "6px",
                          flexWrap: "wrap",
                        }}
                      >
                        <span
                          style={{
                            background: "rgba(15, 23, 42, 0.85)",
                            backdropFilter: "blur(4px)",
                            color: "#38bdf8",
                            padding: "3px 8px",
                            borderRadius: "6px",
                            fontSize: "11px",
                            fontWeight: 700,
                          }}
                        >
                          {im.imovelCodigo}
                        </span>
                        {im.tipo && (
                          <span
                            style={{
                              background: "rgba(15, 23, 42, 0.85)",
                              backdropFilter: "blur(4px)",
                              color: "#ffffff",
                              padding: "3px 8px",
                              borderRadius: "6px",
                              fontSize: "11px",
                              fontWeight: 600,
                            }}
                          >
                            {im.tipo}
                          </span>
                        )}
                      </div>

                      <div style={{ position: "absolute", top: "10px", right: "10px" }}>
                        <span
                          style={{
                            padding: "4px 10px",
                            borderRadius: "999px",
                            fontSize: "11px",
                            fontWeight: 700,
                            background:
                              im.status === "disponivel"
                                ? "#dcfce7"
                                : im.status === "proposta_em_analise"
                                  ? "#fef3c7"
                                  : im.status === "vendido_em_parceria"
                                    ? "#e0e7ff"
                                    : "#f1f5f9",
                            color:
                              im.status === "disponivel"
                                ? "#166534"
                                : im.status === "proposta_em_analise"
                                  ? "#92400e"
                                  : im.status === "vendido_em_parceria"
                                    ? "#3730a3"
                                    : "#475569",
                          }}
                        >
                          {im.status === "disponivel"
                            ? "✓ Disponível"
                            : im.status === "proposta_em_analise"
                              ? "⏳ Proposta em Análise"
                              : im.status === "reservado_parceria"
                                ? "🔒 Reservado"
                                : im.status === "vendido_em_parceria"
                                  ? "⭐ Vendido em Parceria"
                                  : "Inativo"}
                        </span>
                      </div>

                      {/* Botão de Ver Todas as Fotos */}
                      <button
                        type="button"
                        onClick={() =>
                          setModalVisualizarFotos({
                            aberto: true,
                            titulo: im.titulo,
                            fotos: im.fotos && im.fotos.length > 0 ? im.fotos : [fotoPrincipal],
                            indexAtivo: 0,
                          })
                        }
                        style={{
                          position: "absolute",
                          bottom: "10px",
                          right: "10px",
                          background: "rgba(15, 23, 42, 0.75)",
                          color: "#ffffff",
                          border: "none",
                          padding: "4px 8px",
                          borderRadius: "6px",
                          fontSize: "11px",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                          cursor: "pointer",
                        }}
                      >
                        <Camera size={13} /> {totalFotos} fotos
                      </button>
                    </div>

                    {/* Conteúdo do Imóvel */}
                    <div style={{ padding: "18px", flex: 1, display: "flex", flexDirection: "column" }}>
                      <div
                        style={{
                          fontSize: "12px",
                          color: "#64748b",
                          display: "flex",
                          alignItems: "center",
                          gap: "4px",
                          marginBottom: "4px",
                        }}
                      >
                        <MapPin size={13} style={{ color: "#ef4444" }} />
                        {im.bairro || "Jardim Tarumã"} • {im.cidade || "Tangará da Serra/MT"}
                      </div>

                      <h3
                        style={{
                          fontSize: "16px",
                          fontWeight: 700,
                          margin: "0 0 10px 0",
                          color: "#0f172a",
                          lineHeight: "1.3",
                        }}
                      >
                        {im.titulo}
                      </h3>

                      {/* Preço de Venda */}
                      <div style={{ fontSize: "20px", fontWeight: 800, color: "#16a34a", marginBottom: "14px" }}>
                        R$ {im.valor.toLocaleString("pt-BR")},00
                      </div>

                      {/* Bloco de Comissão e Split Regulamentado */}
                      <div
                        style={{
                          background: "#f8fafc",
                          borderRadius: "10px",
                          border: "1px solid #e2e8f0",
                          padding: "12px",
                          marginBottom: "14px",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            fontSize: "12px",
                            marginBottom: "6px",
                            color: "#475569",
                          }}
                        >
                          <span>Comissão Total ({im.percentualComissaoTotal || 6}%):</span>
                          <strong style={{ color: "#0f172a" }}>R$ {im.comissaoTotal.toLocaleString("pt-BR")},00</strong>
                        </div>

                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "1fr 1fr",
                            gap: "8px",
                            paddingTop: "8px",
                            borderTop: "1px dashed #cbd5e1",
                          }}
                        >
                          <div
                            style={{
                              background: "#ffffff",
                              padding: "6px 8px",
                              borderRadius: "6px",
                              border: "1px solid #e2e8f0",
                            }}
                          >
                            <div style={{ fontSize: "10px", color: "#64748b", fontWeight: 600 }}>
                              SPLIT CAPTADOR ({im.splitCaptadorPct}%)
                            </div>
                            <div style={{ fontSize: "13px", fontWeight: 800, color: "#2563eb", marginTop: "2px" }}>
                              R${" "}
                              {(im.valorSplitCaptador || im.comissaoTotal * (im.splitCaptadorPct / 100)).toLocaleString(
                                "pt-BR",
                              )}
                              ,00
                            </div>
                          </div>

                          <div
                            style={{
                              background: "#ffffff",
                              padding: "6px 8px",
                              borderRadius: "6px",
                              border: "1px solid #e2e8f0",
                            }}
                          >
                            <div style={{ fontSize: "10px", color: "#64748b", fontWeight: 600 }}>
                              SPLIT VENDEDOR ({im.splitVendedorPct}%)
                            </div>
                            <div style={{ fontSize: "13px", fontWeight: 800, color: "#16a34a", marginTop: "2px" }}>
                              R${" "}
                              {(im.valorSplitVendedor || im.comissaoTotal * (im.splitVendedorPct / 100)).toLocaleString(
                                "pt-BR",
                              )}
                              ,00
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Metragens e Características */}
                      <div
                        style={{
                          display: "flex",
                          gap: "10px",
                          flexWrap: "wrap",
                          fontSize: "12px",
                          color: "#475569",
                          marginBottom: "14px",
                        }}
                      >
                        {im.areaM2 ? <span>📐 {im.areaM2} m²</span> : null}
                        {im.quartos ? <span>🛏️ {im.quartos} quartos</span> : null}
                        {im.suites ? <span>🛁 {im.suites} suítes</span> : null}
                        {im.vagas ? <span>🚗 {im.vagas} vagas</span> : null}
                      </div>

                      {/* Responsável e Regras */}
                      <div
                        style={{
                          fontSize: "11px",
                          color: "#64748b",
                          marginBottom: "16px",
                          borderTop: "1px solid #f1f5f9",
                          paddingTop: "10px",
                        }}
                      >
                        <div>
                          Captador Responsável: <strong>{im.corretorCaptador}</strong>
                        </div>
                        {im.regrasParceria && (
                          <div style={{ marginTop: "4px", color: "#475569" }}>
                            <em>Regras: {im.regrasParceria}</em>
                          </div>
                        )}
                      </div>

                      {/* Botões de Ação */}
                      <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: "8px" }}>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                          <button
                            type="button"
                            onClick={() => abrirModalEditarImovel(im)}
                            style={{
                              padding: "8px",
                              background: "#f8fafc",
                              color: "#334155",
                              border: "1px solid #cbd5e1",
                              borderRadius: "6px",
                              fontWeight: 600,
                              fontSize: "12px",
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: "4px",
                            }}
                          >
                            <Edit3 size={13} /> Editar Imóvel
                          </button>

                          <button
                            type="button"
                            onClick={() => handleExcluirImovel(im.id, im.imovelCodigo)}
                            style={{
                              padding: "8px",
                              background: "#fff1f2",
                              color: "#be123c",
                              border: "1px solid #fecdd3",
                              borderRadius: "6px",
                              fontWeight: 600,
                              fontSize: "12px",
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: "4px",
                            }}
                          >
                            <Trash2 size={13} /> Excluir
                          </button>
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                          <button
                            type="button"
                            onClick={() => {
                              setTermoImovelId(im.id);
                              setAbaAtiva("termo");
                            }}
                            style={{
                              padding: "8px",
                              background: "#eff6ff",
                              color: "#1d4ed8",
                              border: "1px solid #bfdbfe",
                              borderRadius: "6px",
                              fontWeight: 600,
                              fontSize: "12px",
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: "4px",
                            }}
                          >
                            <FileText size={13} /> Gerar Termo
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              const link = `${window.location.origin}/imovel/${im.imovelCodigo}?parceiro=co-corretagem`;
                              navigator.clipboard?.writeText(link).catch(() => {});
                              setMensagem(`Link exclusivo do parceiro copiado: ${link}`);
                            }}
                            style={{
                              padding: "8px",
                              background: "#f1f5f9",
                              color: "#334155",
                              border: "1px solid #cbd5e1",
                              borderRadius: "6px",
                              fontWeight: 600,
                              fontSize: "12px",
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: "4px",
                            }}
                          >
                            <Share2 size={13} /> Copiar Link
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ABA: RADAR DE OPORTUNIDADES PARTICULARES (IA) */}
      {abaAtiva === "oportunidades_ia" && (
        <div>
          {/* Banner de Destaque do Radar IA */}
          <div
            style={{
              background: "linear-gradient(135deg, #2e1065 0%, #3b0764 50%, #1e1b4b 100%)",
              color: "#ffffff",
              borderRadius: "14px",
              padding: "24px",
              marginBottom: "24px",
              boxShadow: "0 10px 25px -5px rgba(46, 16, 101, 0.3)",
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
                <span
                  style={{
                    background: "rgba(168, 85, 247, 0.25)",
                    color: "#d8b4fe",
                    padding: "4px 12px",
                    borderRadius: "999px",
                    fontSize: "12px",
                    fontWeight: 700,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    marginBottom: "8px",
                  }}
                >
                  <Sparkles size={14} /> MOTOR COGNITIVO DE IA • RADAR DE CAPTAÇÃO DIRETA COM PROPRIETÁRIO
                </span>
                <h2 style={{ fontSize: "22px", fontWeight: 800, margin: "4px 0", color: "#ffffff" }}>
                  Oportunidades de Venda & Locação Direta em Tangará da Serra
                </h2>
                <p
                  style={{
                    color: "#e9d5ff",
                    fontSize: "13px",
                    margin: "6px 0 0",
                    maxWidth: "800px",
                    lineHeight: "1.5",
                  }}
                >
                  Identificação automática de imóveis anunciados por particulares (placas, OLX, Facebook Marketplace e
                  indicações locais), cálculo de deságio frente à média de m² apurada no bairro, score de viabilidade de
                  intermediação e roteiros consultivos personalizados de abordagem no WhatsApp.
                </p>
              </div>

              <button
                type="button"
                onClick={carregarDados}
                style={{
                  padding: "10px 18px",
                  background: "rgba(255, 255, 255, 0.12)",
                  color: "#ffffff",
                  border: "1px solid rgba(255, 255, 255, 0.2)",
                  borderRadius: "8px",
                  fontWeight: 600,
                  fontSize: "13px",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <RefreshCw size={14} /> Atualizar Radar
              </button>
            </div>

            {/* KPIs do Radar */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                gap: "14px",
                marginTop: "20px",
                paddingTop: "18px",
                borderTop: "1px solid rgba(255, 255, 255, 0.15)",
              }}
            >
              <div style={{ background: "rgba(255, 255, 255, 0.08)", padding: "12px 14px", borderRadius: "10px" }}>
                <div style={{ fontSize: "11px", color: "#d8b4fe", display: "flex", alignItems: "center", gap: "6px" }}>
                  <Target size={13} /> Oportunidades Ativas
                </div>
                <div style={{ fontSize: "22px", fontWeight: 800, color: "#ffffff", marginTop: "4px" }}>
                  {metricasIa.totalOportunidades}
                </div>
                <div style={{ fontSize: "11px", color: "#e9d5ff" }}>
                  {metricasIa.totalVenda} Venda • {metricasIa.totalLocacao} Locação
                </div>
              </div>

              <div style={{ background: "rgba(255, 255, 255, 0.08)", padding: "12px 14px", borderRadius: "10px" }}>
                <div style={{ fontSize: "11px", color: "#d8b4fe", display: "flex", alignItems: "center", gap: "6px" }}>
                  <TrendingDown size={13} /> Deságio Médio Regional
                </div>
                <div style={{ fontSize: "22px", fontWeight: 800, color: "#4ade80", marginTop: "4px" }}>
                  -{metricasIa.desagioMedioPct}%
                </div>
                <div style={{ fontSize: "11px", color: "#e9d5ff" }}>Abaixo do valor médio de mercado</div>
              </div>

              <div style={{ background: "rgba(255, 255, 255, 0.08)", padding: "12px 14px", borderRadius: "10px" }}>
                <div style={{ fontSize: "11px", color: "#d8b4fe", display: "flex", alignItems: "center", gap: "6px" }}>
                  <Building2 size={13} /> VGV Potencial Venda
                </div>
                <div style={{ fontSize: "20px", fontWeight: 800, color: "#38bdf8", marginTop: "4px" }}>
                  R$ {metricasIa.vgvTotalVenda.toLocaleString("pt-BR")},00
                </div>
                <div style={{ fontSize: "11px", color: "#e9d5ff" }}>Em carteira identificada</div>
              </div>

              <div style={{ background: "rgba(255, 255, 255, 0.08)", padding: "12px 14px", borderRadius: "10px" }}>
                <div style={{ fontSize: "11px", color: "#d8b4fe", display: "flex", alignItems: "center", gap: "6px" }}>
                  <DollarSign size={13} /> Potencial de Honorários
                </div>
                <div style={{ fontSize: "20px", fontWeight: 800, color: "#facc15", marginTop: "4px" }}>
                  R$ {metricasIa.comissaoTotalEstimada.toLocaleString("pt-BR")},00
                </div>
                <div style={{ fontSize: "11px", color: "#e9d5ff" }}>6% venda + 1º aluguel locação</div>
              </div>

              <div style={{ background: "rgba(255, 255, 255, 0.08)", padding: "12px 14px", borderRadius: "10px" }}>
                <div style={{ fontSize: "11px", color: "#d8b4fe", display: "flex", alignItems: "center", gap: "6px" }}>
                  <Sparkles size={13} /> Score Médio da IA
                </div>
                <div style={{ fontSize: "22px", fontWeight: 800, color: "#c084fc", marginTop: "4px" }}>
                  {metricasIa.scoreMedioIa}/100
                </div>
                <div style={{ fontSize: "11px", color: "#e9d5ff" }}>Alta viabilidade de fechamento</div>
              </div>
            </div>
          </div>

          {/* Scanner de Novos Anúncios com IA */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "20px",
              marginBottom: "24px",
              boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
              <SearchCheck size={18} style={{ color: "#7c3aed" }} />
              <h3 style={{ fontSize: "16px", fontWeight: 700, margin: 0, color: "#0f172a" }}>
                Escanear Anúncio Particular com Motor Cognitivo de IA
              </h3>
            </div>
            <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 16px" }}>
              Cole a URL de um anúncio (Facebook Marketplace, OLX, Web) ou digite as informações de uma placa/indicação
              local de Tangará da Serra. A IA estimará o valor de m², calculará o deságio e gerará o roteiro de
              abordagem.
            </p>

            <form onSubmit={handleAnalisarAnuncioIa}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 180px 220px 170px",
                  gap: "12px",
                  alignItems: "flex-end",
                }}
              >
                <div>
                  <label
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      display: "block",
                      marginBottom: "4px",
                    }}
                  >
                    URL do Anúncio ou Texto da Placa/Proprietário:
                  </label>
                  <input
                    type="text"
                    value={scannerTexto}
                    onChange={(e) => setScannerTexto(e.target.value)}
                    placeholder="Ex: Vendo casa no Jardim Tarumã direto com proprietário urgente por R$ 680 mil..."
                    required
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      display: "block",
                      marginBottom: "4px",
                    }}
                  >
                    Finalidade:
                  </label>
                  <select
                    value={scannerFinalidade}
                    onChange={(e) => setScannerFinalidade(e.target.value as "venda" | "locacao")}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      background: "#ffffff",
                      boxSizing: "border-box",
                    }}
                  >
                    <option value="venda">Venda</option>
                    <option value="locacao">Locação</option>
                  </select>
                </div>

                <div>
                  <label
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      display: "block",
                      marginBottom: "4px",
                    }}
                  >
                    Bairro (Tangará da Serra):
                  </label>
                  <select
                    value={scannerBairro}
                    onChange={(e) => setScannerBairro(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      background: "#ffffff",
                      boxSizing: "border-box",
                    }}
                  >
                    <option value="Jardim Tarumã">Jardim Tarumã</option>
                    <option value="Jardim Buritis">Jardim Buritis</option>
                    <option value="Jardim Europa">Jardim Europa</option>
                    <option value="Centro">Centro</option>
                    <option value="Vila Alta">Vila Alta</option>
                    <option value="Monte Líbano">Monte Líbano</option>
                  </select>
                </div>

                <div>
                  <button
                    type="submit"
                    disabled={scannerCarregando}
                    style={{
                      width: "100%",
                      padding: "10px 16px",
                      background: "#7c3aed",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: "8px",
                      fontWeight: 700,
                      fontSize: "13px",
                      cursor: scannerCarregando ? "not-allowed" : "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                      boxShadow: "0 2px 8px rgba(124, 58, 237, 0.3)",
                    }}
                  >
                    <Sparkles size={14} /> {scannerCarregando ? "Analisando..." : "Analisar Anúncio"}
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* Barra de Filtros */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "10px",
              padding: "14px 18px",
              marginBottom: "20px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              <span style={{ fontSize: "12px", fontWeight: 700, color: "#475569" }}>Filtros Rápidos:</span>
              <button
                type="button"
                onClick={() => setFiltroOperacaoIa("todos")}
                style={{
                  padding: "6px 12px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  background: filtroOperacaoIa === "todos" ? "#7c3aed" : "#ffffff",
                  color: filtroOperacaoIa === "todos" ? "#ffffff" : "#475569",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Todos ({oportunidadesIa.length})
              </button>
              <button
                type="button"
                onClick={() => setFiltroOperacaoIa("venda")}
                style={{
                  padding: "6px 12px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  background: filtroOperacaoIa === "venda" ? "#16a34a" : "#ffffff",
                  color: filtroOperacaoIa === "venda" ? "#ffffff" : "#475569",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                🏠 Só Venda ({oportunidadesIa.filter((i) => i.tipoOperacao === "venda").length})
              </button>
              <button
                type="button"
                onClick={() => setFiltroOperacaoIa("locacao")}
                style={{
                  padding: "6px 12px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  background: filtroOperacaoIa === "locacao" ? "#2563eb" : "#ffffff",
                  color: filtroOperacaoIa === "locacao" ? "#ffffff" : "#475569",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                🔑 Só Locação ({oportunidadesIa.filter((i) => i.tipoOperacao === "locacao").length})
              </button>
              <button
                type="button"
                onClick={() => setFiltroUrgenciaIa(filtroUrgenciaIa === "alta" ? "todos" : "alta")}
                style={{
                  padding: "6px 12px",
                  borderRadius: "6px",
                  border: "1px solid #fecdd3",
                  background: filtroUrgenciaIa === "alta" ? "#e11d48" : "#fff1f2",
                  color: filtroUrgenciaIa === "alta" ? "#ffffff" : "#be123c",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <Flame size={13} /> Alta Urgência (&gt;15% Deságio)
              </button>
            </div>

            <div style={{ display: "flex", gap: "10px" }}>
              <select
                value={filtroBairroIa}
                onChange={(e) => setFiltroBairroIa(e.target.value)}
                style={{
                  padding: "6px 10px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  fontSize: "12px",
                  background: "#ffffff",
                }}
              >
                <option value="todos">Todos os Bairros</option>
                <option value="Tarumã">Jardim Tarumã</option>
                <option value="Buritis">Jardim Buritis</option>
                <option value="Europa">Jardim Europa</option>
                <option value="Centro">Centro</option>
              </select>

              <select
                value={filtroStatusIa}
                onChange={(e) => setFiltroStatusIa(e.target.value)}
                style={{
                  padding: "6px 10px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  fontSize: "12px",
                  background: "#ffffff",
                }}
              >
                <option value="todos">Todos os Status</option>
                <option value="disponivel">Disponível no Radar</option>
                <option value="em_contato">Em Negociação</option>
                <option value="captado">Já Captado p/ Parceria</option>
              </select>
            </div>
          </div>

          {/* Grade de Oportunidades Particulares */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(420px, 1fr))", gap: "20px" }}>
            {oportunidadesIa
              .filter((op) => {
                if (filtroOperacaoIa !== "todos" && op.tipoOperacao !== filtroOperacaoIa) return false;
                if (filtroUrgenciaIa !== "todos" && op.urgenciaDetectada !== filtroUrgenciaIa) return false;
                if (filtroBairroIa !== "todos" && !op.bairro.toLowerCase().includes(filtroBairroIa.toLowerCase()))
                  return false;
                if (filtroStatusIa !== "todos" && op.status !== filtroStatusIa) return false;
                return true;
              })
              .map((op) => {
                return (
                  <div
                    key={op.id}
                    style={{
                      background: "#ffffff",
                      borderRadius: "14px",
                      border: op.status === "captado" ? "2px solid #16a34a" : "1px solid #e2e8f0",
                      overflow: "hidden",
                      boxShadow: "0 4px 12px rgba(0, 0, 0, 0.05)",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                    }}
                  >
                    <div>
                      {/* Topo com Foto e Badges */}
                      <div style={{ position: "relative", height: "190px", background: "#f1f5f9" }}>
                        <img
                          src={op.fotoCapa || "/videos/fachada_sobrado.jpg"}
                          alt={op.titulo}
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        />
                        <div
                          style={{
                            position: "absolute",
                            top: "12px",
                            left: "12px",
                            display: "flex",
                            gap: "6px",
                            flexWrap: "wrap",
                          }}
                        >
                          <span
                            style={{
                              background: op.tipoOperacao === "venda" ? "#16a34a" : "#2563eb",
                              color: "#ffffff",
                              padding: "4px 10px",
                              borderRadius: "6px",
                              fontSize: "11px",
                              fontWeight: 800,
                              textTransform: "uppercase",
                              boxShadow: "0 2px 4px rgba(0,0,0,0.3)",
                            }}
                          >
                            {op.tipoOperacao === "venda" ? "Venda Direta" : "Locação Direta"}
                          </span>

                          <span
                            style={{
                              background: "#dc2626",
                              color: "#ffffff",
                              padding: "4px 10px",
                              borderRadius: "6px",
                              fontSize: "11px",
                              fontWeight: 800,
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                              boxShadow: "0 2px 4px rgba(0,0,0,0.3)",
                            }}
                          >
                            <Flame size={12} /> -{op.percentualDesagio}% Deságio
                          </span>
                        </div>

                        {/* Badge de Score IA */}
                        <div
                          style={{
                            position: "absolute",
                            top: "12px",
                            right: "12px",
                            background: "rgba(15, 23, 42, 0.85)",
                            backdropFilter: "blur(4px)",
                            color: "#ffffff",
                            padding: "6px 10px",
                            borderRadius: "8px",
                            fontSize: "11px",
                            fontWeight: 700,
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            border: "1px solid rgba(255, 255, 255, 0.2)",
                          }}
                        >
                          <span style={{ fontSize: "9px", color: "#d8b4fe", textTransform: "uppercase" }}>
                            Score IA
                          </span>
                          <span style={{ fontSize: "14px", fontWeight: 800, color: "#4ade80" }}>
                            {op.scoreIntermediacaoIa}/100
                          </span>
                        </div>

                        {/* Origem e Dias no Mercado */}
                        <div
                          style={{
                            position: "absolute",
                            bottom: "8px",
                            left: "12px",
                            background: "rgba(0, 0, 0, 0.7)",
                            color: "#ffffff",
                            padding: "3px 8px",
                            borderRadius: "4px",
                            fontSize: "10px",
                            fontWeight: 600,
                          }}
                        >
                          Origem: {op.contatoParticularOrigem} • {op.diasNoMercado} dias anunciado
                        </div>
                      </div>

                      {/* Conteúdo do Card */}
                      <div style={{ padding: "18px" }}>
                        <div style={{ fontSize: "12px", color: "#64748b", fontWeight: 600, marginBottom: "4px" }}>
                          {op.bairro} • {op.cidade}
                        </div>
                        <h4
                          style={{
                            fontSize: "16px",
                            fontWeight: 700,
                            color: "#0f172a",
                            margin: "0 0 10px",
                            lineHeight: "1.3",
                          }}
                        >
                          {op.titulo}
                        </h4>

                        {/* Bloco Comparativo Financeiro */}
                        <div
                          style={{
                            background: "#faf5ff",
                            borderRadius: "10px",
                            border: "1px solid #f3e8ff",
                            padding: "12px",
                            marginBottom: "14px",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "baseline",
                              marginBottom: "6px",
                            }}
                          >
                            <span
                              style={{
                                fontSize: "11px",
                                color: "#6b21a8",
                                fontWeight: 700,
                                textTransform: "uppercase",
                              }}
                            >
                              Valor Pedido pelo Particular:
                            </span>
                            <span style={{ fontSize: "18px", fontWeight: 800, color: "#581c87" }}>
                              R$ {op.valorAnunciado.toLocaleString("pt-BR")},00{" "}
                              {op.tipoOperacao === "locacao" ? "/mês" : ""}
                            </span>
                          </div>

                          <div
                            style={{
                              display: "grid",
                              gridTemplateColumns: "1fr 1fr",
                              gap: "8px",
                              paddingTop: "8px",
                              borderTop: "1px dashed #e9d5ff",
                              fontSize: "11px",
                            }}
                          >
                            <div>
                              <div style={{ color: "#64748b" }}>Média Região ({op.bairro}):</div>
                              <div style={{ fontWeight: 700, color: "#0f172a" }}>
                                R$ {op.valorMedioMercadoRegiao.toLocaleString("pt-BR")},00
                              </div>
                            </div>
                            <div>
                              <div style={{ color: "#64748b" }}>Economia Comprador:</div>
                              <div style={{ fontWeight: 700, color: "#16a34a" }}>
                                R$ {op.economiaEstimadaComprador.toLocaleString("pt-BR")},00
                              </div>
                            </div>
                          </div>

                          <div
                            style={{
                              marginTop: "8px",
                              paddingTop: "6px",
                              borderTop: "1px dashed #e9d5ff",
                              fontSize: "11px",
                              display: "flex",
                              justifyContent: "space-between",
                            }}
                          >
                            <span style={{ color: "#64748b" }}>Potencial de Honorários (Intermediação):</span>
                            <strong style={{ color: "#b45309" }}>
                              R$ {op.potencialHonorarios.toLocaleString("pt-BR")},00
                            </strong>
                          </div>
                        </div>

                        {/* Características do Imóvel */}
                        <div
                          style={{
                            display: "flex",
                            gap: "8px",
                            flexWrap: "wrap",
                            fontSize: "11px",
                            color: "#475569",
                            marginBottom: "12px",
                          }}
                        >
                          {op.areaM2 ? <span>📐 {op.areaM2} m²</span> : null}
                          {op.quartos ? <span>🛏️ {op.quartos} quartos</span> : null}
                          {op.suites ? <span>🛁 {op.suites} suíte(s)</span> : null}
                          {op.vagas ? <span>🚗 {op.vagas} vagas</span> : null}
                        </div>

                        {/* Parecer Analítico da IA */}
                        <div
                          style={{
                            background: "#f8fafc",
                            border: "1px solid #e2e8f0",
                            borderRadius: "8px",
                            padding: "10px 12px",
                            fontSize: "11px",
                            color: "#334155",
                            lineHeight: "1.45",
                            marginBottom: "14px",
                          }}
                        >
                          <div
                            style={{
                              fontWeight: 700,
                              color: "#7c3aed",
                              marginBottom: "4px",
                              display: "flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            <Sparkles size={12} /> Diagnóstico do Motor de IA Casa Nova:
                          </div>
                          <div>
                            <strong>Oportunidade:</strong> {op.analiseIa.motivoOportunidade}
                          </div>
                          <div style={{ marginTop: "4px" }}>
                            <strong>Por que intermediar:</strong> {op.analiseIa.porQueIntermediar}
                          </div>
                          <div style={{ marginTop: "4px", color: "#be123c" }}>
                            <strong>Risco do particular:</strong> {op.analiseIa.riscoParticular}
                          </div>
                        </div>

                        {/* Dados do Contato Particular */}
                        <div
                          style={{
                            fontSize: "12px",
                            color: "#475569",
                            marginBottom: "16px",
                            borderTop: "1px solid #f1f5f9",
                            paddingTop: "10px",
                          }}
                        >
                          <div>
                            <strong>Contato:</strong> {op.contatoParticularNome}
                          </div>
                          <div style={{ color: "#2563eb", fontWeight: 600 }}>
                            WhatsApp: {op.contatoParticularTelefone}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Botões de Ação do Card */}
                    <div style={{ padding: "0 18px 18px", display: "flex", flexDirection: "column", gap: "8px" }}>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                        <button
                          type="button"
                          onClick={() => abrirModalRoteiro(op)}
                          style={{
                            padding: "9px",
                            background: "#f5f3ff",
                            color: "#6d28d9",
                            border: "1px solid #ddd6fe",
                            borderRadius: "6px",
                            fontWeight: 700,
                            fontSize: "12px",
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "6px",
                          }}
                        >
                          <MessageSquare size={13} /> Roteiro WhatsApp (IA)
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCaptarOportunidade(op)}
                          disabled={op.status === "captado"}
                          style={{
                            padding: "9px",
                            background: op.status === "captado" ? "#ecfdf5" : "#16a34a",
                            color: op.status === "captado" ? "#065f46" : "#ffffff",
                            border: op.status === "captado" ? "1px solid #a7f3d0" : "none",
                            borderRadius: "6px",
                            fontWeight: 700,
                            fontSize: "12px",
                            cursor: op.status === "captado" ? "default" : "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "6px",
                            boxShadow: op.status === "captado" ? "none" : "0 2px 6px rgba(22, 163, 74, 0.3)",
                          }}
                        >
                          {op.status === "captado" ? "✓ Imóvel Captado" : "+ Captar (Split 50/50)"}
                        </button>
                      </div>

                      {/* Seletor de Status Rápido */}
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          fontSize: "11px",
                        }}
                      >
                        <span style={{ color: "#64748b" }}>Status no Radar:</span>
                        <select
                          value={op.status}
                          onChange={(e) =>
                            handleAlterarStatusOp(op.id, e.target.value as OportunidadeParticularIa["status"])
                          }
                          style={{
                            padding: "4px 8px",
                            borderRadius: "4px",
                            border: "1px solid #cbd5e1",
                            fontSize: "11px",
                            background: "#ffffff",
                          }}
                        >
                          <option value="disponivel">Disponível</option>
                          <option value="em_contato">Em Contato / Negociação</option>
                          <option value="captado">Captado Oficialmente</option>
                          <option value="descartado">Descartado</option>
                        </select>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* ABA 2: REDE DE CORRETORES PARCEIROS */}
      {abaAtiva === "corretores" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))", gap: "20px" }}>
          {corretores.map((c) => (
            <div
              key={c.id}
              style={{
                background: "#ffffff",
                borderRadius: "12px",
                border: "1px solid #e2e8f0",
                padding: "20px",
                boxShadow: "0 2px 4px rgba(0, 0, 0, 0.04)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    marginBottom: "12px",
                  }}
                >
                  <div>
                    <h3 style={{ fontSize: "16px", fontWeight: 700, margin: "0 0 2px", color: "#0f172a" }}>{c.nome}</h3>
                    <div style={{ fontSize: "13px", fontWeight: 600, color: "#2563eb" }}>
                      {c.creci} • {c.cidade}
                    </div>
                    {c.imobiliaria && (
                      <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>{c.imobiliaria}</div>
                    )}
                  </div>
                  <span
                    style={{
                      background: "#ecfdf5",
                      color: "#065f46",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      fontSize: "11px",
                      fontWeight: 700,
                    }}
                  >
                    Split: {c.taxaSplitPadrao}%
                  </span>
                </div>

                <div
                  style={{
                    background: "#f8fafc",
                    padding: "12px",
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                    marginBottom: "16px",
                  }}
                >
                  <div
                    style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "6px", color: "#334155" }}
                  >
                    <Phone size={13} style={{ color: "#2563eb" }} />
                    <span>WhatsApp: {c.telefone}</span>
                  </div>
                  <div
                    style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "6px", color: "#334155" }}
                  >
                    <DollarSign size={13} style={{ color: "#16a34a" }} />
                    <span>Chave Pix: {c.chavePix || "Não cadastrada"}</span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      color: "#64748b",
                      paddingTop: "6px",
                      borderTop: "1px dashed #cbd5e1",
                    }}
                  >
                    <span>
                      Imóveis em Parceria: <strong>{c.imoveisEmParceria}</strong>
                    </span>
                    <span>
                      Vendas Fechadas: <strong>{c.vendasFechadas}</strong>
                    </span>
                  </div>
                </div>
              </div>

              {/* Botões do Corretor */}
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <a
                  href={`https://wa.me/${c.telefone.replace(/\D/g, "")}?text=${encodeURIComponent(`Olá ${c.nome}, sou da Casa Nova Imóveis. Vamos falar sobre co-corretagem e novos imóveis em parceria?`)}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    flex: 1,
                    padding: "8px 12px",
                    background: "#22c55e",
                    color: "#ffffff",
                    borderRadius: "6px",
                    textDecoration: "none",
                    fontWeight: 600,
                    fontSize: "12px",
                    textAlign: "center",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                  }}
                >
                  <Phone size={13} /> WhatsApp
                </a>

                <button
                  type="button"
                  onClick={() => {
                    setCorretorEmEdicaoId(c.id);
                    setFormCorretor({
                      nome: c.nome,
                      creci: c.creci,
                      telefone: c.telefone,
                      email: c.email,
                      imobiliaria: c.imobiliaria || "",
                      cidade: c.cidade,
                      chavePix: c.chavePix,
                      taxaSplitPadrao: c.taxaSplitPadrao,
                      status: c.status,
                    });
                    setModalCorretorAberto(true);
                  }}
                  style={{
                    padding: "8px 12px",
                    background: "#f1f5f9",
                    color: "#334155",
                    border: "1px solid #cbd5e1",
                    borderRadius: "6px",
                    fontWeight: 600,
                    fontSize: "12px",
                    cursor: "pointer",
                  }}
                >
                  <Edit3 size={13} />
                </button>

                <button
                  type="button"
                  onClick={() => handleExcluirCorretor(c.id, c.nome)}
                  style={{
                    padding: "8px 12px",
                    background: "#fff1f2",
                    color: "#be123c",
                    border: "1px solid #fecdd3",
                    borderRadius: "6px",
                    fontWeight: 600,
                    fontSize: "12px",
                    cursor: "pointer",
                  }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ABA 3: TERMO OFICIAL DE CO-CORRETAGEM DINÂMICO */}
      {abaAtiva === "termo" && (
        <div style={{ background: "#ffffff", borderRadius: "14px", border: "1px solid #e2e8f0", padding: "28px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "20px",
              flexWrap: "wrap",
              gap: "14px",
              paddingBottom: "16px",
              borderBottom: "1px solid #e2e8f0",
            }}
          >
            <div>
              <h2 style={{ fontSize: "18px", fontWeight: 800, margin: 0, color: "#0f172a" }}>
                Termo Oficial de Co-corretagem e Partilha de Honorários
              </h2>
              <p style={{ color: "#64748b", margin: "4px 0 0", fontSize: "13px" }}>
                Regulamentado pelo Art. 728 do Código Civil Brasileiro, Lei Federal 6.530/78 e Resolução COFECI nº
                326/92.
              </p>
            </div>

            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => window.print()}
                style={{
                  padding: "8px 16px",
                  background: "#2563eb",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "8px",
                  fontWeight: 600,
                  fontSize: "13px",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Printer size={15} /> Imprimir Termo A4
              </button>

              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById("texto-termo-oficial");
                  if (el) {
                    navigator.clipboard?.writeText(el.textContent || "").catch(() => {});
                    setMensagem("Texto do termo oficial copiado para a área de transferência!");
                  }
                }}
                style={{
                  padding: "8px 16px",
                  background: "#f1f5f9",
                  color: "#334155",
                  border: "1px solid #cbd5e1",
                  borderRadius: "8px",
                  fontWeight: 600,
                  fontSize: "13px",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Copy size={15} /> Copiar Texto
              </button>
            </div>
          </div>

          {/* Seletores de Imóvel e Corretor para personalização dinâmica */}
          <div
            style={{
              background: "#f8fafc",
              padding: "16px",
              borderRadius: "10px",
              border: "1px solid #e2e8f0",
              marginBottom: "24px",
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "16px",
            }}
          >
            <div>
              <label
                style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "6px" }}
              >
                1. Selecionar Imóvel da Carteira:
              </label>
              <select
                value={termoImovelId}
                onChange={(e) => setTermoImovelId(e.target.value)}
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  background: "#ffffff",
                }}
              >
                {imoveis.map((i) => (
                  <option key={i.id} value={i.id}>
                    [{i.imovelCodigo}] {i.titulo} — R$ {i.valor.toLocaleString("pt-BR")},00
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "6px" }}
              >
                2. Selecionar Corretor(a) Parceiro(a):
              </label>
              <select
                value={termoCorretorId}
                onChange={(e) => setTermoCorretorId(e.target.value)}
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  background: "#ffffff",
                }}
              >
                {corretores.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome} ({c.creci}) — {c.imobiliaria || c.cidade}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Documento do Termo Formatado */}
          <div
            id="texto-termo-oficial"
            style={{
              fontSize: "13px",
              lineHeight: "1.7",
              color: "#1e293b",
              background: "#ffffff",
              padding: "32px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              maxWidth: "850px",
              margin: "0 auto",
              boxShadow: "0 2px 8px rgba(0, 0, 0, 0.05)",
            }}
          >
            <div style={{ textAlign: "center", marginBottom: "24px" }}>
              <h3 style={{ fontSize: "15px", fontWeight: 800, margin: "0 0 4px", textTransform: "uppercase" }}>
                Instrumento Particular de Co-corretagem Imobiliária & Partilha de Honorários
              </h3>
              <p style={{ fontSize: "12px", color: "#64748b", margin: 0 }}>
                Comarca de Tangará da Serra - Estado de Mato Grosso
              </p>
            </div>

            <p>
              Pelo presente instrumento particular, de um lado:
              <br />
              <strong>CASA NOVA IMÓVEIS E CONSTRUTORA LTDA</strong>, pessoa jurídica de direito privado, inscrita no
              CNPJ sob o nº 31.442.890/0001-92, portadora do <strong>CRECI J 6949</strong>, com sede na Rua Antônio
              Hortolani, nº 663-W, Centro, Tangará da Serra/MT, doravante denominada{" "}
              <strong>IMOBILIÁRIA CAPTADORA</strong>, neste ato representada por seu responsável técnico{" "}
              <strong>Rodrigo Gonçalves</strong>,
              <br />
              e, de outro lado:
              <br />
              <strong>{corretorTermoSelecionado?.nome || "CORRETOR(A) PARCEIRO(A)"}</strong>, inscrito(a) no{" "}
              <strong>{corretorTermoSelecionado?.creci || "CRECI-MT"}</strong>, com atuação profissional em{" "}
              {corretorTermoSelecionado?.cidade || "Tangará da Serra/MT"}, telefone WhatsApp{" "}
              {corretorTermoSelecionado?.telefone || ""}, doravante denominado(a){" "}
              <strong>CORRETOR(A) PARCEIRO(A) VENDEDOR(A)</strong>,
            </p>

            <p>Têm entre si, justo e acordado, o presente termo sob as seguintes cláusulas:</p>

            <p>
              <strong>CLÁUSULA PRIMEIRA - DO OBJETO E IDENTIFICAÇÃO DO IMÓVEL:</strong>
              <br />O presente termo tem por objeto a intermediação imobiliária conjunta (co-corretagem) para alienação
              do imóvel código <strong>{imovelTermoSelecionado?.imovelCodigo || "CS-1042"}</strong>, denominado:{" "}
              <em>"{imovelTermoSelecionado?.titulo}"</em>, localizado em{" "}
              <strong>{imovelTermoSelecionado?.bairro || "Jardim Tarumã"}, Tangará da Serra/MT</strong>, com valor de
              comercialização autorizado de{" "}
              <strong>R$ {(imovelTermoSelecionado?.valor || 0).toLocaleString("pt-BR")},00</strong>.
            </p>

            <p>
              <strong>CLÁUSULA SEGUNDA - DA PARTILHA DE HONORÁRIOS (SPLIT DE COMISSÃO):</strong>
              <br />
              Em conformidade estrita com o <strong>Art. 728 do Código Civil Brasileiro</strong>, pela conclusão do
              negócio jurídico com êxito, a comissão total fixada em{" "}
              <strong>{imovelTermoSelecionado?.percentualComissaoTotal || 6}%</strong> (no montante estimado de R${" "}
              {(imovelTermoSelecionado?.comissaoTotal || 0).toLocaleString("pt-BR")},00) será partilhada entre as partes
              na seguinte proporção:
              <br />• <strong>{imovelTermoSelecionado?.splitCaptadorPct || 50}%</strong> para a IMOBILIÁRIA CAPTADORA
              (R${" "}
              {(
                (imovelTermoSelecionado?.comissaoTotal || 0) *
                ((imovelTermoSelecionado?.splitCaptadorPct || 50) / 100)
              ).toLocaleString("pt-BR")}
              ,00);
              <br />• <strong>{imovelTermoSelecionado?.splitVendedorPct || 50}%</strong> para o(a) CORRETOR(A)
              PARCEIRO(A) VENDEDOR(A) (R${" "}
              {(
                (imovelTermoSelecionado?.comissaoTotal || 0) *
                ((imovelTermoSelecionado?.splitVendedorPct || 50) / 100)
              ).toLocaleString("pt-BR")}
              ,00).
            </p>

            <p>
              <strong>CLÁUSULA TERCEIRA - DA FORMA E PRAZO DE REPASSE:</strong>
              <br />O pagamento do split de comissão ao(à) CORRETOR(A) PARCEIRO(A) será realizado pela IMOBILIÁRIA
              CAPTADORA no prazo improrrogável de até <strong>48 (quarenta e oito) horas úteis</strong> após a
              liquidação financeira dos honorários pelo vendedor/comprador, através de transferência bancária
              instantânea (PIX) para a chave cadastrada:{" "}
              <strong>
                {corretorTermoSelecionado?.chavePix || corretorTermoSelecionado?.telefone || "PIX do Corretor"}
              </strong>
              .
            </p>

            <p>
              <strong>CLÁUSULA QUARTA - DO NÃO ALICIAMENTO E ÉTICA PROFISSIONAL:</strong>
              <br />
              As partes obrigam-se a manter absoluta confidencialidade das informações cadastrais dos clientes e
              proprietários, sendo expressamente vedado qualquer contato direto ou aliciamento do proprietário do imóvel
              pela parte parceira sem a anuência formal e por escrito da IMOBILIÁRIA CAPTADORA, sob pena de perda
              imediata dos honorários e comunicação ao Tribunal de Ética e Disciplina do CRECI-MT.
            </p>

            <p>
              <strong>CLÁUSULA QUINTA - DO FORO:</strong>
              <br />
              Para dirimir quaisquer dúvidas oriundas deste instrumento, as partes elegem o Foro da Comarca de Tangará
              da Serra/MT, com renúncia expressa a qualquer outro.
            </p>

            <div
              style={{
                marginTop: "40px",
                paddingTop: "20px",
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "32px",
                textAlign: "center",
              }}
            >
              <div>
                _____________________________________________
                <br />
                <strong>CASA NOVA IMÓVEIS E CONSTRUTORA</strong>
                <br />
                CRECI J 6949 • Rodrigo Gonçalves
              </div>
              <div>
                _____________________________________________
                <br />
                <strong>{corretorTermoSelecionado?.nome || "CORRETOR(A) PARCEIRO(A)"}</strong>
                <br />
                {corretorTermoSelecionado?.creci || "CRECI-MT"}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ABA 4: SIMULADOR DE SPLIT & HONORÁRIOS */}
      {abaAtiva === "calculadora" && (
        <div style={{ background: "#ffffff", borderRadius: "14px", border: "1px solid #e2e8f0", padding: "28px" }}>
          <h2 style={{ fontSize: "18px", fontWeight: 800, margin: "0 0 6px", color: "#0f172a" }}>
            Simulador de Split de Co-corretagem & Repasse Líquido
          </h2>
          <p style={{ color: "#64748b", margin: "0 0 24px", fontSize: "13px" }}>
            Calcule a comissão total da negociação, a divisão acordada entre captador e parceiro e a retenção de
            impostos (ISS/IRRF).
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px", maxWidth: "900px" }}>
            <div style={{ background: "#f8fafc", padding: "20px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
              <div style={{ marginBottom: "16px" }}>
                <label
                  style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "6px" }}
                >
                  Valor da Venda do Imóvel (R$):
                </label>
                <input
                  type="number"
                  value={calcValor}
                  onChange={(e) => setCalcValor(Number(e.target.value))}
                  style={{
                    width: "100%",
                    padding: "10px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "15px",
                    fontWeight: 700,
                  }}
                />
              </div>

              <div style={{ marginBottom: "16px" }}>
                <label
                  style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "6px" }}
                >
                  Comissão Total (% sobre a venda):
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={calcPctComissao}
                  onChange={(e) => setCalcPctComissao(Number(e.target.value))}
                  style={{
                    width: "100%",
                    padding: "10px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "14px",
                  }}
                />
              </div>

              <div>
                <label
                  style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "6px" }}
                >
                  Divisão do Split: {calcSplitCaptador}% Captador / {100 - calcSplitCaptador}% Parceiro Vendedor
                </label>
                <input
                  type="range"
                  min="20"
                  max="80"
                  step="5"
                  value={calcSplitCaptador}
                  onChange={(e) => setCalcSplitCaptador(Number(e.target.value))}
                  style={{ width: "100%" }}
                />
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "#64748b" }}>
                  <span>20/80</span>
                  <span style={{ fontWeight: 700, color: "#2563eb" }}>50/50 Padrão</span>
                  <span>80/20</span>
                </div>
              </div>
            </div>

            {/* Resultado do Cálculo */}
            <div
              style={{
                background: "#f0fdf4",
                padding: "20px",
                borderRadius: "10px",
                border: "1px solid #bbf7d0",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div>
                <div style={{ fontSize: "12px", fontWeight: 700, color: "#166534", textTransform: "uppercase" }}>
                  Demonstrativo Financeiro do Negócio
                </div>

                <div style={{ marginTop: "14px", paddingBottom: "12px", borderBottom: "1px dashed #86efac" }}>
                  <div style={{ fontSize: "12px", color: "#475569" }}>Comissão Bruta Total ({calcPctComissao}%):</div>
                  <div style={{ fontSize: "22px", fontWeight: 800, color: "#15803d" }}>
                    R$ {Math.round((calcValor * calcPctComissao) / 100).toLocaleString("pt-BR")},00
                  </div>
                </div>

                <div style={{ marginTop: "14px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div
                    style={{ background: "#ffffff", padding: "10px", borderRadius: "8px", border: "1px solid #bbf7d0" }}
                  >
                    <div style={{ fontSize: "11px", color: "#64748b", fontWeight: 600 }}>
                      PARTE CAPTADOR ({calcSplitCaptador}%)
                    </div>
                    <div style={{ fontSize: "16px", fontWeight: 800, color: "#2563eb", marginTop: "2px" }}>
                      R${" "}
                      {Math.round(((calcValor * calcPctComissao) / 100) * (calcSplitCaptador / 100)).toLocaleString(
                        "pt-BR",
                      )}
                      ,00
                    </div>
                  </div>

                  <div
                    style={{ background: "#ffffff", padding: "10px", borderRadius: "8px", border: "1px solid #bbf7d0" }}
                  >
                    <div style={{ fontSize: "11px", color: "#64748b", fontWeight: 600 }}>
                      PARTE PARCEIRO ({100 - calcSplitCaptador}%)
                    </div>
                    <div style={{ fontSize: "16px", fontWeight: 800, color: "#16a34a", marginTop: "2px" }}>
                      R${" "}
                      {Math.round(
                        ((calcValor * calcPctComissao) / 100) * ((100 - calcSplitCaptador) / 100),
                      ).toLocaleString("pt-BR")}
                      ,00
                    </div>
                  </div>
                </div>
              </div>

              <div
                style={{
                  fontSize: "11px",
                  color: "#166534",
                  marginTop: "16px",
                  background: "rgba(255,255,255,0.7)",
                  padding: "8px 10px",
                  borderRadius: "6px",
                }}
              >
                ✓ Repasse garantido via Pix em até 48h após liquidação de escritura na Comarca de Tangará da Serra.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ROTEIRO DE ABORDAGEM PERSONALIZADO (IA) */}
      {modalRoteiroAberto && oportunidadeRoteiro && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10000,
            padding: "20px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "16px",
              maxWidth: "680px",
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              border: "1px solid #e2e8f0",
            }}
          >
            <div
              style={{
                padding: "20px 24px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "linear-gradient(135deg, #2e1065 0%, #4c1d95 100%)",
                color: "#ffffff",
                borderRadius: "16px 16px 0 0",
              }}
            >
              <div>
                <span
                  style={{
                    background: "rgba(255, 255, 255, 0.2)",
                    color: "#ffffff",
                    padding: "2px 8px",
                    borderRadius: "999px",
                    fontSize: "10px",
                    fontWeight: 700,
                    textTransform: "uppercase",
                  }}
                >
                  IA Cognitiva de Abordagem
                </span>
                <h2 style={{ fontSize: "17px", fontWeight: 800, margin: "4px 0 0", color: "#ffffff" }}>
                  Roteiro de Abordagem: {oportunidadeRoteiro.titulo}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalRoteiroAberto(false)}
                style={{ background: "none", border: "none", color: "#ffffff", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: "24px" }}>
              {/* Seleção de Tom de Abordagem */}
              <div style={{ marginBottom: "16px" }}>
                <label
                  style={{ fontSize: "11px", fontWeight: 700, color: "#475569", display: "block", marginBottom: "8px" }}
                >
                  Selecione o Tom da Proposta de Intermediação:
                </label>
                <div
                  style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "8px" }}
                >
                  <button
                    type="button"
                    onClick={() => handleMudarTomRoteiro("consultivo")}
                    style={{
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      background: tomRoteiro === "consultivo" ? "#7c3aed" : "#f8fafc",
                      color: tomRoteiro === "consultivo" ? "#ffffff" : "#334155",
                      fontSize: "11px",
                      fontWeight: 700,
                      cursor: "pointer",
                      textAlign: "center",
                    }}
                  >
                    👔 Consultivo Padrão
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMudarTomRoteiro("urgente")}
                    style={{
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      background: tomRoteiro === "urgente" ? "#7c3aed" : "#f8fafc",
                      color: tomRoteiro === "urgente" ? "#ffffff" : "#334155",
                      fontSize: "11px",
                      fontWeight: 700,
                      cursor: "pointer",
                      textAlign: "center",
                    }}
                  >
                    ⚡ Fechamento Ágil
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMudarTomRoteiro("investidor")}
                    style={{
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      background: tomRoteiro === "investidor" ? "#7c3aed" : "#f8fafc",
                      color: tomRoteiro === "investidor" ? "#ffffff" : "#334155",
                      fontSize: "11px",
                      fontWeight: 700,
                      cursor: "pointer",
                      textAlign: "center",
                    }}
                  >
                    💼 Investidores Agro
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMudarTomRoteiro("locacao_garantida")}
                    style={{
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      background: tomRoteiro === "locacao_garantida" ? "#7c3aed" : "#f8fafc",
                      color: tomRoteiro === "locacao_garantida" ? "#ffffff" : "#334155",
                      fontSize: "11px",
                      fontWeight: 700,
                      cursor: "pointer",
                      textAlign: "center",
                    }}
                  >
                    🛡️ Locação Garantida
                  </button>
                </div>
              </div>

              {/* Argumentos-chave identificados pela IA */}
              <div
                style={{
                  background: "#f0fdf4",
                  border: "1px solid #bbf7d0",
                  borderRadius: "8px",
                  padding: "12px",
                  marginBottom: "16px",
                }}
              >
                <div style={{ fontSize: "11px", fontWeight: 700, color: "#166534", marginBottom: "6px" }}>
                  Argumentos Fortes Recomendados pela IA para Fechamento:
                </div>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  {(oportunidadeRoteiro.roteiroAbordagemIa.argumentosChave || []).map((arg) => (
                    <span
                      key={`arg-${arg}`}
                      style={{
                        background: "#ffffff",
                        color: "#15803d",
                        border: "1px solid #86efac",
                        padding: "3px 8px",
                        borderRadius: "4px",
                        fontSize: "11px",
                        fontWeight: 600,
                      }}
                    >
                      ✓ {arg}
                    </span>
                  ))}
                </div>
              </div>

              {/* Texto do Script Formatado para WhatsApp */}
              <div style={{ marginBottom: "20px" }}>
                <label
                  style={{ fontSize: "11px", fontWeight: 700, color: "#475569", display: "block", marginBottom: "6px" }}
                >
                  Mensagem Pronta para Envio no WhatsApp:
                </label>
                <textarea
                  rows={6}
                  value={scriptRoteiroEditado}
                  onChange={(e) => setScriptRoteiroEditado(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    lineHeight: "1.5",
                    boxSizing: "border-box",
                    fontFamily: "inherit",
                  }}
                />
              </div>

              {/* Ações do Modal */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "10px",
                  flexWrap: "wrap",
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(scriptRoteiroEditado).catch(() => {});
                    setCopiadoFeedback(true);
                    setTimeout(() => setCopiadoFeedback(false), 2500);
                  }}
                  style={{
                    padding: "10px 18px",
                    background: "#f1f5f9",
                    color: "#334155",
                    border: "1px solid #cbd5e1",
                    borderRadius: "8px",
                    fontWeight: 600,
                    fontSize: "13px",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Copy size={14} /> {copiadoFeedback ? "✓ Mensagem Copiada!" : "Copiar Texto"}
                </button>

                <div style={{ display: "flex", gap: "10px" }}>
                  <button
                    type="button"
                    onClick={() => setModalRoteiroAberto(false)}
                    style={{
                      padding: "10px 16px",
                      background: "#ffffff",
                      color: "#64748b",
                      border: "1px solid #cbd5e1",
                      borderRadius: "8px",
                      fontWeight: 600,
                      fontSize: "13px",
                      cursor: "pointer",
                    }}
                  >
                    Fechar
                  </button>

                  <a
                    href={`https://wa.me/${oportunidadeRoteiro.contatoParticularTelefone.replace(/\D/g, "")}?text=${encodeURIComponent(scriptRoteiroEditado)}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      padding: "10px 20px",
                      background: "#22c55e",
                      color: "#ffffff",
                      borderRadius: "8px",
                      textDecoration: "none",
                      fontWeight: 700,
                      fontSize: "13px",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      boxShadow: "0 2px 8px rgba(34, 197, 94, 0.3)",
                    }}
                  >
                    <MessageSquare size={14} /> Abrir no WhatsApp
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: CADASTRAR / EDITAR IMÓVEL EM PARCERIA */}
      {modalImovelAberto && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "20px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "16px",
              maxWidth: "800px",
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              border: "1px solid #e2e8f0",
            }}
          >
            <div
              style={{
                padding: "20px 24px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h2 style={{ fontSize: "18px", fontWeight: 800, margin: 0, color: "#0f172a" }}>
                {imovelEmEdicaoId ? "✏️ Editar Imóvel em Parceria" : "+ Cadastrar Imóvel para Co-corretagem"}
              </h2>
              <button
                type="button"
                onClick={() => setModalImovelAberto(false)}
                style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSalvarImovel} style={{ padding: "24px" }}>
              {/* Linha 1: Código, Título e Tipo */}
              <div
                style={{ display: "grid", gridTemplateColumns: "140px 1fr 180px", gap: "14px", marginBottom: "16px" }}
              >
                <div>
                  <label
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      display: "block",
                      marginBottom: "4px",
                    }}
                  >
                    Código Imóvel:
                  </label>
                  <input
                    type="text"
                    value={formImovel.imovelCodigo}
                    onChange={(e) => setFormImovel({ ...formImovel, imovelCodigo: e.target.value.toUpperCase() })}
                    placeholder="Ex: CS1042"
                    required
                    style={{
                      width: "100%",
                      padding: "9px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      boxSizing: "border-box",
                      fontWeight: 700,
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      display: "block",
                      marginBottom: "4px",
                    }}
                  >
                    Título do Imóvel:
                  </label>
                  <input
                    type="text"
                    value={formImovel.titulo}
                    onChange={(e) => setFormImovel({ ...formImovel, titulo: e.target.value })}
                    placeholder="Ex: Casa Térrea com Piscina no Jardim Tarumã"
                    required
                    style={{
                      width: "100%",
                      padding: "9px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      display: "block",
                      marginBottom: "4px",
                    }}
                  >
                    Tipo:
                  </label>
                  <select
                    value={formImovel.tipo}
                    onChange={(e) => setFormImovel({ ...formImovel, tipo: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "9px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      background: "#ffffff",
                      boxSizing: "border-box",
                    }}
                  >
                    <option value="Casa Térrea">Casa Térrea</option>
                    <option value="Sobrado">Sobrado</option>
                    <option value="Apartamento">Apartamento</option>
                    <option value="Terreno/Lote">Terreno/Lote</option>
                    <option value="Comercial">Comercial</option>
                    <option value="Chácara/Sítio">Chácara/Sítio</option>
                  </select>
                </div>
              </div>

              {/* Linha 2: Bairro, Cidade, Endereço */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "14px", marginBottom: "16px" }}>
                <div>
                  <label
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      display: "block",
                      marginBottom: "4px",
                    }}
                  >
                    Bairro:
                  </label>
                  <input
                    type="text"
                    value={formImovel.bairro}
                    onChange={(e) => setFormImovel({ ...formImovel, bairro: e.target.value })}
                    placeholder="Ex: Jardim Tarumã"
                    style={{
                      width: "100%",
                      padding: "9px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      display: "block",
                      marginBottom: "4px",
                    }}
                  >
                    Cidade/UF:
                  </label>
                  <input
                    type="text"
                    value={formImovel.cidade}
                    onChange={(e) => setFormImovel({ ...formImovel, cidade: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "9px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      display: "block",
                      marginBottom: "4px",
                    }}
                  >
                    Endereço Completo:
                  </label>
                  <input
                    type="text"
                    value={formImovel.endereco}
                    onChange={(e) => setFormImovel({ ...formImovel, endereco: e.target.value })}
                    placeholder="Rua, número..."
                    style={{
                      width: "100%",
                      padding: "9px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
              </div>

              {/* Linha 3: Bloco Financeiro e Split */}
              <div
                style={{
                  background: "#f8fafc",
                  padding: "16px",
                  borderRadius: "10px",
                  border: "1px solid #e2e8f0",
                  marginBottom: "16px",
                }}
              >
                <div
                  style={{ display: "grid", gridTemplateColumns: "1fr 140px 140px", gap: "14px", marginBottom: "12px" }}
                >
                  <div>
                    <label
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        color: "#334155",
                        display: "block",
                        marginBottom: "4px",
                      }}
                    >
                      Valor do Imóvel (R$):
                    </label>
                    <input
                      type="number"
                      value={formImovel.valor}
                      onChange={(e) => setFormImovel({ ...formImovel, valor: Number(e.target.value) })}
                      required
                      style={{
                        width: "100%",
                        padding: "9px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "15px",
                        fontWeight: 700,
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        color: "#334155",
                        display: "block",
                        marginBottom: "4px",
                      }}
                    >
                      Comissão Total (%):
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      value={formImovel.percentualComissaoTotal}
                      onChange={(e) =>
                        setFormImovel({ ...formImovel, percentualComissaoTotal: Number(e.target.value) })
                      }
                      style={{
                        width: "100%",
                        padding: "9px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        color: "#334155",
                        display: "block",
                        marginBottom: "4px",
                      }}
                    >
                      Total Comissão (R$):
                    </label>
                    <div
                      style={{
                        padding: "9px",
                        background: "#ffffff",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        fontWeight: 800,
                        color: "#16a34a",
                      }}
                    >
                      R$ {comissaoTotalForm.toLocaleString("pt-BR")},00
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "14px",
                    paddingTop: "12px",
                    borderTop: "1px dashed #cbd5e1",
                  }}
                >
                  <div>
                    <label
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        color: "#2563eb",
                        display: "block",
                        marginBottom: "4px",
                      }}
                    >
                      Split Captador ({formImovel.splitCaptadorPct}%):
                    </label>
                    <input
                      type="number"
                      value={formImovel.splitCaptadorPct}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setFormImovel({ ...formImovel, splitCaptadorPct: val, splitVendedorPct: 100 - val });
                      }}
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        boxSizing: "border-box",
                      }}
                    />
                    <span style={{ fontSize: "11px", color: "#64748b", marginTop: "2px", display: "block" }}>
                      Equivalente a: <strong>R$ {splitCaptadorReaisForm.toLocaleString("pt-BR")},00</strong>
                    </span>
                  </div>

                  <div>
                    <label
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        color: "#16a34a",
                        display: "block",
                        marginBottom: "4px",
                      }}
                    >
                      Split Vendedor ({formImovel.splitVendedorPct}%):
                    </label>
                    <input
                      type="number"
                      value={formImovel.splitVendedorPct}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setFormImovel({ ...formImovel, splitVendedorPct: val, splitCaptadorPct: 100 - val });
                      }}
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        boxSizing: "border-box",
                      }}
                    />
                    <span style={{ fontSize: "11px", color: "#64748b", marginTop: "2px", display: "block" }}>
                      Equivalente a: <strong>R$ {splitVendedorReaisForm.toLocaleString("pt-BR")},00</strong>
                    </span>
                  </div>
                </div>
              </div>

              {/* Linha 4: Gestão de Fotos e Imagens */}
              <div style={{ marginBottom: "16px" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "8px",
                  }}
                >
                  <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>
                    Fotos do Imóvel ({formImovel.fotos.length} adicionadas):
                  </label>
                  <label
                    style={{
                      padding: "6px 12px",
                      background: "#eff6ff",
                      color: "#1d4ed8",
                      borderRadius: "6px",
                      border: "1px solid #bfdbfe",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <Upload size={14} /> Selecionar Fotos do Computador
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={handleUploadFotoInput}
                      style={{ display: "none" }}
                    />
                  </label>
                </div>

                {/* Miniaturas de Fotos Adicionadas */}
                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "10px" }}>
                  {formImovel.fotos.map((f, idx) => (
                    <div
                      key={`form-foto-${f}`}
                      style={{
                        position: "relative",
                        width: "110px",
                        height: "80px",
                        borderRadius: "8px",
                        overflow: "hidden",
                        border: formImovel.fotoCapa === f ? "3px solid #2563eb" : "1px solid #cbd5e1",
                      }}
                    >
                      <img src={f} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                      <button
                        type="button"
                        onClick={() => setFormImovel({ ...formImovel, fotoCapa: f })}
                        title="Definir como foto de capa"
                        style={{
                          position: "absolute",
                          bottom: "2px",
                          left: "2px",
                          background: formImovel.fotoCapa === f ? "#2563eb" : "rgba(0,0,0,0.6)",
                          color: "#ffffff",
                          border: "none",
                          borderRadius: "4px",
                          fontSize: "9px",
                          padding: "2px 4px",
                          cursor: "pointer",
                        }}
                      >
                        {formImovel.fotoCapa === f ? "★ Capa" : "Capa"}
                      </button>

                      {formImovel.fotos.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const filtradas = formImovel.fotos.filter((_, i) => i !== idx);
                            setFormImovel({
                              ...formImovel,
                              fotos: filtradas,
                              fotoCapa: formImovel.fotoCapa === f ? filtradas[0] || "" : formImovel.fotoCapa,
                            });
                          }}
                          style={{
                            position: "absolute",
                            top: "2px",
                            right: "2px",
                            background: "rgba(239, 68, 68, 0.9)",
                            color: "#ffffff",
                            border: "none",
                            borderRadius: "50%",
                            width: "18px",
                            height: "18px",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            padding: 0,
                          }}
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Atalhos de Fotos Sugeridas do Acervo */}
                <div style={{ fontSize: "11px", color: "#64748b" }}>
                  Adicionar do acervo de Tangará da Serra:
                  {FOTOS_SUGERIDAS_TANGARA.map((s) => (
                    <button
                      key={s.url}
                      type="button"
                      onClick={() => {
                        if (!formImovel.fotos.includes(s.url)) {
                          setFormImovel({ ...formImovel, fotos: [...formImovel.fotos, s.url] });
                        }
                      }}
                      style={{
                        marginLeft: "6px",
                        background: "none",
                        border: "none",
                        color: "#2563eb",
                        cursor: "pointer",
                        textDecoration: "underline",
                        fontSize: "11px",
                      }}
                    >
                      + {s.rotulo}
                    </button>
                  ))}
                </div>
              </div>

              {/* Linha 5: Características, Metragens e Status */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(4, 1fr) 180px",
                  gap: "10px",
                  marginBottom: "16px",
                }}
              >
                <div>
                  <label
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      display: "block",
                      marginBottom: "4px",
                    }}
                  >
                    Área Total (m²):
                  </label>
                  <input
                    type="number"
                    value={formImovel.areaM2}
                    onChange={(e) => setFormImovel({ ...formImovel, areaM2: Number(e.target.value) })}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      display: "block",
                      marginBottom: "4px",
                    }}
                  >
                    Quartos:
                  </label>
                  <input
                    type="number"
                    value={formImovel.quartos}
                    onChange={(e) => setFormImovel({ ...formImovel, quartos: Number(e.target.value) })}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      display: "block",
                      marginBottom: "4px",
                    }}
                  >
                    Suítes:
                  </label>
                  <input
                    type="number"
                    value={formImovel.suites}
                    onChange={(e) => setFormImovel({ ...formImovel, suites: Number(e.target.value) })}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      display: "block",
                      marginBottom: "4px",
                    }}
                  >
                    Vagas:
                  </label>
                  <input
                    type="number"
                    value={formImovel.vagas}
                    onChange={(e) => setFormImovel({ ...formImovel, vagas: Number(e.target.value) })}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      display: "block",
                      marginBottom: "4px",
                    }}
                  >
                    Status da Parceria:
                  </label>
                  <select
                    value={formImovel.status}
                    onChange={(e) =>
                      setFormImovel({ ...formImovel, status: e.target.value as ImovelCompartilhadoParceria["status"] })
                    }
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      background: "#ffffff",
                      boxSizing: "border-box",
                    }}
                  >
                    <option value="disponivel">Disponível</option>
                    <option value="proposta_em_analise">Proposta em Análise</option>
                    <option value="reservado_parceria">Reservado</option>
                    <option value="vendido_em_parceria">Vendido em Parceria</option>
                    <option value="inativo">Inativo</option>
                  </select>
                </div>
              </div>

              {/* Linha 6: Regras da Parceria e Descrição */}
              <div style={{ marginBottom: "20px" }}>
                <label
                  style={{ fontSize: "11px", fontWeight: 700, color: "#475569", display: "block", marginBottom: "4px" }}
                >
                  Regras Específicas de Co-corretagem e Visitas:
                </label>
                <input
                  type="text"
                  value={formImovel.regrasParceria}
                  onChange={(e) => setFormImovel({ ...formImovel, regrasParceria: e.target.value })}
                  placeholder="Ex: Agendar visita com 24h de antecedência. Não passar contato direto ao proprietário."
                  style={{
                    width: "100%",
                    padding: "9px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    boxSizing: "border-box",
                    marginBottom: "12px",
                  }}
                />

                <label
                  style={{ fontSize: "11px", fontWeight: 700, color: "#475569", display: "block", marginBottom: "4px" }}
                >
                  Descrição Completa do Imóvel:
                </label>
                <textarea
                  rows={3}
                  value={formImovel.descricao}
                  onChange={(e) => setFormImovel({ ...formImovel, descricao: e.target.value })}
                  placeholder="Detalhes sobre acabamentos, localização, documentação..."
                  style={{
                    width: "100%",
                    padding: "9px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              {/* Botões do Rodapé do Modal */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "10px",
                  borderTop: "1px solid #e2e8f0",
                  paddingTop: "16px",
                }}
              >
                <button
                  type="button"
                  onClick={() => setModalImovelAberto(false)}
                  style={{
                    padding: "10px 18px",
                    background: "#f1f5f9",
                    color: "#475569",
                    border: "none",
                    borderRadius: "8px",
                    fontWeight: 600,
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "10px 22px",
                    background: "#2563eb",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "8px",
                    fontWeight: 700,
                    fontSize: "13px",
                    cursor: "pointer",
                    boxShadow: "0 4px 12px rgba(37, 99, 235, 0.3)",
                  }}
                >
                  {imovelEmEdicaoId ? "Salvar Alterações" : "Cadastrar Imóvel em Parceria"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: CADASTRAR / EDITAR CORRETOR PARCEIRO */}
      {modalCorretorAberto && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "20px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "16px",
              maxWidth: "540px",
              width: "100%",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              border: "1px solid #e2e8f0",
            }}
          >
            <div
              style={{
                padding: "20px 24px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h2 style={{ fontSize: "18px", fontWeight: 800, margin: 0, color: "#0f172a" }}>
                {corretorEmEdicaoId ? "✏️ Editar Corretor Parceiro" : "+ Homologar Corretor Parceiro"}
              </h2>
              <button
                type="button"
                onClick={() => setModalCorretorAberto(false)}
                style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSalvarCorretor} style={{ padding: "24px" }}>
              <div style={{ marginBottom: "14px" }}>
                <label
                  style={{ fontSize: "11px", fontWeight: 700, color: "#475569", display: "block", marginBottom: "4px" }}
                >
                  Nome Completo:
                </label>
                <input
                  type="text"
                  value={formCorretor.nome}
                  onChange={(e) => setFormCorretor({ ...formCorretor, nome: e.target.value })}
                  placeholder="Nome do Corretor"
                  required
                  style={{
                    width: "100%",
                    padding: "9px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "14px" }}>
                <div>
                  <label
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      display: "block",
                      marginBottom: "4px",
                    }}
                  >
                    Nº do CRECI:
                  </label>
                  <input
                    type="text"
                    value={formCorretor.creci}
                    onChange={(e) => setFormCorretor({ ...formCorretor, creci: e.target.value })}
                    placeholder="Ex: CRECI-MT 12345"
                    required
                    style={{
                      width: "100%",
                      padding: "9px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      display: "block",
                      marginBottom: "4px",
                    }}
                  >
                    Imobiliária / Empresa:
                  </label>
                  <input
                    type="text"
                    value={formCorretor.imobiliaria}
                    onChange={(e) => setFormCorretor({ ...formCorretor, imobiliaria: e.target.value })}
                    placeholder="Ex: Autônomo ou Nome"
                    style={{
                      width: "100%",
                      padding: "9px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "14px" }}>
                <div>
                  <label
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      display: "block",
                      marginBottom: "4px",
                    }}
                  >
                    Telefone WhatsApp:
                  </label>
                  <input
                    type="text"
                    value={formCorretor.telefone}
                    onChange={(e) => setFormCorretor({ ...formCorretor, telefone: e.target.value })}
                    placeholder="+55 (65) 99999-0000"
                    style={{
                      width: "100%",
                      padding: "9px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      display: "block",
                      marginBottom: "4px",
                    }}
                  >
                    E-mail:
                  </label>
                  <input
                    type="email"
                    value={formCorretor.email}
                    onChange={(e) => setFormCorretor({ ...formCorretor, email: e.target.value })}
                    placeholder="corretor@parceiro.com.br"
                    style={{
                      width: "100%",
                      padding: "9px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 120px", gap: "12px", marginBottom: "20px" }}>
                <div>
                  <label
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      display: "block",
                      marginBottom: "4px",
                    }}
                  >
                    Chave Pix p/ Repasse:
                  </label>
                  <input
                    type="text"
                    value={formCorretor.chavePix}
                    onChange={(e) => setFormCorretor({ ...formCorretor, chavePix: e.target.value })}
                    placeholder="Chave Pix do Corretor"
                    style={{
                      width: "100%",
                      padding: "9px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      display: "block",
                      marginBottom: "4px",
                    }}
                  >
                    Split Padrão (%):
                  </label>
                  <input
                    type="number"
                    value={formCorretor.taxaSplitPadrao}
                    onChange={(e) => setFormCorretor({ ...formCorretor, taxaSplitPadrao: Number(e.target.value) })}
                    style={{
                      width: "100%",
                      padding: "9px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      boxSizing: "border-box",
                      fontWeight: 700,
                    }}
                  />
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "10px",
                  borderTop: "1px solid #e2e8f0",
                  paddingTop: "16px",
                }}
              >
                <button
                  type="button"
                  onClick={() => setModalCorretorAberto(false)}
                  style={{
                    padding: "10px 18px",
                    background: "#f1f5f9",
                    color: "#475569",
                    border: "none",
                    borderRadius: "8px",
                    fontWeight: 600,
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "10px 22px",
                    background: "#2563eb",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "8px",
                    fontWeight: 700,
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  {corretorEmEdicaoId ? "Salvar Parceiro" : "Homologar Corretor"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: VISUALIZADOR DE FOTOS EM ALTA RESOLUÇÃO */}
      {modalVisualizarFotos.aberto && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.9)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10000,
            padding: "20px",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "1000px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              color: "#ffffff",
              marginBottom: "12px",
            }}
          >
            <div>
              <h3 style={{ fontSize: "16px", fontWeight: 700, margin: 0 }}>{modalVisualizarFotos.titulo}</h3>
              <span style={{ fontSize: "12px", color: "#94a3b8" }}>
                Foto {modalVisualizarFotos.indexAtivo + 1} de {modalVisualizarFotos.fotos.length}
              </span>
            </div>

            <div style={{ display: "flex", gap: "10px" }}>
              <a
                href={modalVisualizarFotos.fotos[modalVisualizarFotos.indexAtivo]}
                download="kit_parceiro_foto.jpg"
                target="_blank"
                rel="noreferrer"
                style={{
                  background: "#2563eb",
                  color: "#ffffff",
                  padding: "6px 14px",
                  borderRadius: "6px",
                  textDecoration: "none",
                  fontSize: "12px",
                  fontWeight: 600,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Download size={14} /> Baixar Foto em Alta
              </a>

              <button
                type="button"
                onClick={() => setModalVisualizarFotos({ ...modalVisualizarFotos, aberto: false })}
                style={{ background: "none", border: "none", color: "#ffffff", cursor: "pointer" }}
              >
                <X size={24} />
              </button>
            </div>
          </div>

          <div
            style={{
              maxWidth: "1000px",
              width: "100%",
              height: "65vh",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <img
              src={modalVisualizarFotos.fotos[modalVisualizarFotos.indexAtivo]}
              alt=""
              style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain", borderRadius: "10px" }}
            />
          </div>

          {/* Miniaturas de navegação */}
          {modalVisualizarFotos.fotos.length > 1 && (
            <div style={{ display: "flex", gap: "8px", marginTop: "14px", overflowX: "auto", maxWidth: "1000px" }}>
              {modalVisualizarFotos.fotos.map((f, i) => (
                <button
                  key={`modal-foto-${f}`}
                  type="button"
                  onClick={() => setModalVisualizarFotos({ ...modalVisualizarFotos, indexAtivo: i })}
                  style={{
                    width: "70px",
                    height: "50px",
                    borderRadius: "6px",
                    overflow: "hidden",
                    border: modalVisualizarFotos.indexAtivo === i ? "2px solid #38bdf8" : "1px solid #475569",
                    padding: 0,
                    background: "none",
                    cursor: "pointer",
                  }}
                >
                  <img src={f} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default ParceriasImobiliarias;
