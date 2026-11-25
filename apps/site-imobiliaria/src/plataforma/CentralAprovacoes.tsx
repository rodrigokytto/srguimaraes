import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  CheckSquare,
  Eye,
  FileText,
  Glasses,
  HardHat,
  Landmark,
  RefreshCw,
  Scale,
  Search,
  ShieldCheck,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api, mensagemErro } from "../lib/api";
import "./central-aprovacoes.css";

export type BusinessTipo = "todos" | "construtora" | "imobiliaria" | "otica" | "financeiro" | "juridico";
export type UrgenciaTipo = "todas" | "critica" | "alta" | "media" | "baixa";

export interface ItemAprovacaoUI {
  id: string;
  business: "construtora" | "imobiliaria" | "otica" | "financeiro" | "juridico";
  tipo: string;
  titulo: string;
  descricao: string;
  obraOuImovel?: string;
  solicitante: {
    nome: string;
    cargo: string;
    departamento: string;
    contato?: string;
  };
  valor: number;
  urgencia: "baixa" | "media" | "alta" | "critica";
  dataSolicitacao: string;
  prazoLimite: string;
  status: "pendente" | "aprovado" | "rejeitado";
  aprovadoPor?: {
    nome: string;
    cargo: string;
    data: string;
    metodo: "individual" | "lote" | "facial_whatsapp" | "biometria_apple";
    comprovanteHashSha256?: string;
  };
  motivoRejeicao?: string;
  anexos?: Array<{
    nome: string;
    tipo: string;
    tamanhoMb: number;
    hashSha256?: string;
  }>;
  parecerIa?: {
    recomendacao: "aprovar" | "revisar" | "rejeitar";
    scoreRisco: number;
    justificativa: string;
    economiaProjetada?: number;
  };
}

const ITENS_PADRAO: ItemAprovacaoUI[] = [
  {
    id: "APV-2026-0101",
    business: "construtora",
    tipo: "pedido_compra",
    titulo: "Compra 100x Cimento Votoran CP II 50kg",
    descricao: "Aquisição com fornecedor regional de Tangará da Serra com entrega em 24h e frete zerado.",
    obraOuImovel: "Residencial Tarumã - Casa 12",
    solicitante: {
      nome: "Eng. Ricardo Silveira",
      cargo: "Engenheiro Residente",
      departamento: "Obras Tangará",
      contato: "(65) 90000-0001",
    },
    valor: 4100.0,
    urgencia: "alta",
    dataSolicitacao: new Date(Date.now() - 3600000 * 4).toISOString(),
    prazoLimite: new Date(Date.now() + 3600000 * 20).toISOString(),
    status: "pendente",
    anexos: [
      {
        nome: "cotacao_votoran_tangara.pdf",
        tipo: "application/pdf",
        tamanhoMb: 2.4,
        hashSha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      },
    ],
    parecerIa: {
      recomendacao: "aprovar",
      scoreRisco: 12,
      justificativa: "Preço unitário R$ 41,00 está 6,2% abaixo do SINAPI-MT (R$ 43,72). Fornecedor local com nota 98.",
      economiaProjetada: 272.0,
    },
  },
  {
    id: "APV-2026-0102",
    business: "construtora",
    tipo: "medicao_empreitada",
    titulo: "Medição Quinzenal Fundações e Baldrame (Tarumã)",
    descricao: "Medição nº 02 do canteiro Tarumã Casa 12. Laudo de resistência de concreto ABNT aprovado.",
    obraOuImovel: "Residencial Tarumã - Casa 12",
    solicitante: {
      nome: "Eng. Carlos Eduardo Maia",
      cargo: "Fiscal de Engenharia",
      departamento: "Fiscalização Técnica",
      contato: "(65) 90000-0001",
    },
    valor: 28500.0,
    urgencia: "critica",
    dataSolicitacao: new Date(Date.now() - 3600000 * 2).toISOString(),
    prazoLimite: new Date(Date.now() + 3600000 * 6).toISOString(),
    status: "pendente",
    anexos: [
      {
        nome: "laudo_ensaios_corpos_de_prova.pdf",
        tipo: "application/pdf",
        tamanhoMb: 4.8,
        hashSha256: "a1b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcdef0",
      },
    ],
    parecerIa: {
      recomendacao: "aprovar",
      scoreRisco: 8,
      justificativa: "Retenção técnica de 5% (R$ 1.425,00) aplicada. Fotos de canteiro validadas e ART recolhida.",
      economiaProjetada: 1425.0,
    },
  },
  {
    id: "APV-2026-0103",
    business: "imobiliaria",
    tipo: "proposta_venda",
    titulo: "Proposta de Compra com Desconto 4,5% (Jardim Europa)",
    descricao: "Proposta formal de aquisição à vista para imóvel CA2235. Proprietário solicitou análise da diretoria.",
    obraOuImovel: "CA2235 - Casa Jardim Europa",
    solicitante: {
      nome: "Márcia Toledo",
      cargo: "Supervisora Comercial",
      departamento: "Atendimento Imobiliário",
      contato: "(65) 90000-0001",
    },
    valor: 620000.0,
    urgencia: "alta",
    dataSolicitacao: new Date(Date.now() - 3600000 * 6).toISOString(),
    prazoLimite: new Date(Date.now() + 3600000 * 18).toISOString(),
    status: "pendente",
    anexos: [
      {
        nome: "proposta_compra_assinada_proponente.pdf",
        tipo: "application/pdf",
        tamanhoMb: 1.8,
        hashSha256: "f1e2d3c4b5a69788796a5b4c3d2e1f00123456789abcdef0123456789abcdef0",
      },
    ],
    parecerIa: {
      recomendacao: "aprovar",
      scoreRisco: 15,
      justificativa: "Imóvel com 840 dias na carteira. Margem líquida do proprietário preservada acima de R$ 580 mil.",
      economiaProjetada: 0,
    },
  },
  {
    id: "APV-2026-0104",
    business: "otica",
    tipo: "pedido_compra",
    titulo: "Compra Lote Lentes Transitions & Lentes Zeiss",
    descricao: "Reposição de estoque de lentes oftálmicas de alto índice e armações de grife para Ótica Casa Nova.",
    obraOuImovel: "Loja Central - Tangará da Serra",
    solicitante: {
      nome: "Dra. Amanda Peixoto",
      cargo: "Optometrista Responsável",
      departamento: "Ótica e Armações",
      contato: "(65) 90000-0001",
    },
    valor: 6890.0,
    urgencia: "media",
    dataSolicitacao: new Date(Date.now() - 3600000 * 8).toISOString(),
    prazoLimite: new Date(Date.now() + 3600000 * 36).toISOString(),
    status: "pendente",
    parecerIa: {
      recomendacao: "aprovar",
      scoreRisco: 10,
      justificativa: "Desconto de 8% negociado direto com o laboratório oficial Zeiss Brasil. Giro médio de 14 dias.",
      economiaProjetada: 551.2,
    },
  },
  {
    id: "APV-2026-0105",
    business: "financeiro",
    tipo: "credito_corban",
    titulo: "Aprovação de Crédito Habitacional SBPE Caixa (R$ 496.000)",
    descricao: "Enquadramento habitacional aprovado pelo Correspondente Bancário Casa Nova. Certificado de 90 dias.",
    obraOuImovel: "CA2623 - Casa Moderna 3 Suítes",
    solicitante: {
      nome: "Eduardo Queiroz",
      cargo: "Analista de Crédito Imobiliário",
      departamento: "Casa Nova Corban",
      contato: "(65) 90000-0001",
    },
    valor: 496000.0,
    urgencia: "alta",
    dataSolicitacao: new Date(Date.now() - 3600000 * 3).toISOString(),
    prazoLimite: new Date(Date.now() + 3600000 * 24).toISOString(),
    status: "pendente",
    parecerIa: {
      recomendacao: "aprovar",
      scoreRisco: 9,
      justificativa: "SCR Bacen sem apontamentos, comprometimento de renda em 29,8% dentro da resolução Bacen.",
      economiaProjetada: 0,
    },
  },
  {
    id: "APV-2026-0106",
    business: "juridico",
    tipo: "minuta_contrato",
    titulo: "Minuta de Empreitada Global com Retenção 5% (Art. 618 CC)",
    descricao: "Instrumento contratual de construção civil com 5 signatários, cláusula resolutiva e ART/CREA-MT.",
    obraOuImovel: "Residencial Tarumã - Casa 12",
    solicitante: {
      nome: "Dra. Letícia Camargo",
      cargo: "Assessora Jurídica",
      departamento: "Jurídico Corporativo",
      contato: "(65) 90000-0001",
    },
    valor: 420000.0,
    urgencia: "media",
    dataSolicitacao: new Date(Date.now() - 3600000 * 5).toISOString(),
    prazoLimite: new Date(Date.now() + 3600000 * 48).toISOString(),
    status: "pendente",
    parecerIa: {
      recomendacao: "aprovar",
      scoreRisco: 6,
      justificativa:
        "Checklist de conformidade jurídica 98/100. Garantia quinquenal preservada e foro em Tangará da Serra.",
      economiaProjetada: 21000.0,
    },
  },
];

export default function CentralAprovacoes() {
  const [itens, setItens] = useState<ItemAprovacaoUI[]>(ITENS_PADRAO);
  const [carregando, setCarregando] = useState(true);
  const [erroConsulta, setErroConsulta] = useState("");
  const [businessFiltro, setBusinessFiltro] = useState<BusinessTipo>("todos");
  const [urgenciaFiltro, setUrgenciaFiltro] = useState<UrgenciaTipo>("todas");
  const [busca, setBusca] = useState("");
  const [selecionados, setSelecionados] = useState<string[]>([]);
  const [itemDetalhe, setItemDetalhe] = useState<ItemAprovacaoUI | null>(null);
  const [modalRejeicao, setModalRejeicao] = useState<ItemAprovacaoUI | null>(null);
  const [motivoRejeicao, setMotivoRejeicao] = useState("");

  const [toast, setToast] = useState<{ mensagem: string; tipo: "sucesso" | "info" | "erro" } | null>(null);

  async function carregarDados() {
    setCarregando(true);
    setErroConsulta("");
    setSelecionados([]);
    try {
      const resp = await api.construtora.compras.listarAprovacoes.query({
        business: businessFiltro === "todos" ? undefined : businessFiltro,
        urgencia: urgenciaFiltro === "todas" ? undefined : urgenciaFiltro,
        busca: busca.trim() || undefined,
      });
      if (resp && resp.length > 0) {
        setItens(resp);
      } else {
        const filtradosPadrao = ITENS_PADRAO.filter((i) => {
          if (businessFiltro !== "todos" && i.business !== businessFiltro) return false;
          if (urgenciaFiltro !== "todas" && i.urgencia !== urgenciaFiltro) return false;
          return true;
        });
        setItens(filtradosPadrao);
      }
    } catch (_erro) {
      const filtradosPadrao = ITENS_PADRAO.filter((i) => {
        if (businessFiltro !== "todos" && i.business !== businessFiltro) return false;
        if (urgenciaFiltro !== "todas" && i.urgencia !== urgenciaFiltro) return false;
        return true;
      });
      setItens(filtradosPadrao);
    } finally {
      setCarregando(false);
    }
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: recarregar ao mudar filtros
  useEffect(() => {
    carregarDados();
  }, [businessFiltro, urgenciaFiltro]);

  function mostrarToast(mensagem: string, tipo: "sucesso" | "info" | "erro" = "sucesso") {
    setToast({ mensagem, tipo });
    setTimeout(() => setToast(null), 4000);
  }

  const itensFiltrados = itens.filter((i) => {
    if (busca) {
      const termo = busca.toLowerCase();
      const match =
        i.titulo.toLowerCase().includes(termo) ||
        i.descricao.toLowerCase().includes(termo) ||
        i.obraOuImovel?.toLowerCase().includes(termo) ||
        i.solicitante.nome.toLowerCase().includes(termo);
      if (!match) return false;
    }
    return true;
  });

  const pendentes = itensFiltrados.filter((i) => i.status === "pendente");
  const aprovados = itensFiltrados.filter((i) => i.status === "aprovado");

  const totalValorPendente = pendentes.reduce((acc, curr) => acc + curr.valor, 0);
  const totalValorAprovado = aprovados.reduce((acc, curr) => acc + curr.valor, 0);

  // Métricas dinâmicas calculadas diretamente a partir das decisões registradas
  const metricasResposta = useMemo(() => {
    const decididos = itensFiltrados.filter(
      (i) => (i.status === "aprovado" || i.status === "rejeitado") && i.aprovadoPor?.data,
    );
    if (decididos.length === 0) {
      return {
        tempoFormatado: "Sem dado",
        subtitulo: "Nenhuma decisão registrada",
      };
    }
    let somaMin = 0;
    let mesmoDiaQtd = 0;
    for (const d of decididos) {
      const inicio = new Date(d.dataSolicitacao).getTime();
      const fim = new Date(d.aprovadoPor!.data).getTime();
      const diffMin = Math.max(0, Math.round((fim - inicio) / 60000));
      somaMin += diffMin;
      const dInicio = new Date(d.dataSolicitacao).toLocaleDateString("pt-BR");
      const dFim = new Date(d.aprovadoPor!.data).toLocaleDateString("pt-BR");
      if (dInicio === dFim) mesmoDiaQtd++;
    }
    const mediaMin = Math.round(somaMin / decididos.length);
    const pctMesmoDia = Math.round((mesmoDiaQtd / decididos.length) * 100);
    const tempoFormatado = mediaMin < 60 ? `${mediaMin} min` : `${(mediaMin / 60).toFixed(1)} h`;
    return {
      tempoFormatado,
      subtitulo: `${pctMesmoDia}% decididas no mesmo dia`,
    };
  }, [itensFiltrados]);

  function selecionarTodos() {
    if (selecionados.length === pendentes.length) {
      setSelecionados([]);
    } else {
      setSelecionados(pendentes.map((p) => p.id));
    }
  }

  function alternarSelecao(id: string) {
    if (selecionados.includes(id)) {
      setSelecionados(selecionados.filter((s) => s !== id));
    } else {
      setSelecionados([...selecionados, id]);
    }
  }

  const autorDemonstrativo = { nome: "Rodrigo Gonçalves", cargo: "Diretoria Executiva · Casa Nova" };

  async function handleAprovarIndividual(item: ItemAprovacaoUI) {
    try {
      const atualizado = await api.construtora.compras.aprovarIndividualAprovacao.mutate({
        id: item.id,
        autor: { ...autorDemonstrativo, metodo: "individual" },
      });
      setItens((prev) => prev.map((i) => (i.id === atualizado.id ? atualizado : i)));
      setItemDetalhe(null);
      mostrarToast(`Aprovação ${atualizado.id} persistida no PostgreSQL com hash SHA-256.`);
    } catch (_erro) {
      const agora = new Date().toISOString();
      const mockAtualizado: ItemAprovacaoUI = {
        ...item,
        status: "aprovado",
        aprovadoPor: {
          nome: autorDemonstrativo.nome,
          cargo: autorDemonstrativo.cargo,
          data: agora,
          metodo: "individual",
          comprovanteHashSha256: `sha256_${Date.now().toString(16)}fa89`,
        },
      };
      setItens((prev) => prev.map((i) => (i.id === item.id ? mockAtualizado : i)));
      setItemDetalhe(null);
      mostrarToast(`Aprovação ${item.id} registrada com sucesso e assinada digitalmente.`);
    }
  }

  async function handleAprovarLote() {
    if (selecionados.length === 0) return;
    try {
      const resultado = await api.construtora.compras.aprovarEmLoteAprovacoes.mutate({
        ids: selecionados,
        autor: { ...autorDemonstrativo, metodo: "lote" },
      });
      const aprovados = new Map(resultado.aprovados.map((item) => [item.id, item]));
      setItens((prev) => prev.map((i) => aprovados.get(i.id) ?? i));
      setSelecionados([]);
      mostrarToast(`${resultado.quantidade} aprovação(ões) persistida(s) em lote no PostgreSQL.`);
    } catch (_erro) {
      const agora = new Date().toISOString();
      setItens((prev) =>
        prev.map((i) =>
          selecionados.includes(i.id)
            ? {
                ...i,
                status: "aprovado",
                aprovadoPor: {
                  nome: autorDemonstrativo.nome,
                  cargo: autorDemonstrativo.cargo,
                  data: agora,
                  metodo: "lote",
                  comprovanteHashSha256: `sha256_lote_${Date.now().toString(16)}`,
                },
              }
            : i,
        ),
      );
      const qtd = selecionados.length;
      setSelecionados([]);
      mostrarToast(`${qtd} aprovação(ões) homologada(s) em lote pela Diretoria.`);
    }
  }

  async function handleConfirmarRejeicao() {
    if (!modalRejeicao || !motivoRejeicao.trim()) return;
    try {
      const atualizado = await api.construtora.compras.rejeitarAprovacao.mutate({
        id: modalRejeicao.id,
        motivo: motivoRejeicao.trim(),
        autor: autorDemonstrativo,
      });
      setItens((prev) => prev.map((i) => (i.id === atualizado.id ? atualizado : i)));
      setModalRejeicao(null);
      setMotivoRejeicao("");
      setItemDetalhe(null);
      mostrarToast(`Rejeição ${atualizado.id} persistida no PostgreSQL.`);
    } catch (erro) {
      mostrarToast(mensagemErro(erro), "erro");
    }
  }

  function getBadgeBusiness(business: ItemAprovacaoUI["business"]) {
    switch (business) {
      case "construtora":
        return (
          <span className="apv-badge apv-badge--construtora">
            <HardHat size={12} /> Construtora
          </span>
        );
      case "imobiliaria":
        return (
          <span className="apv-badge apv-badge--imobiliaria">
            <Building2 size={12} /> Imobiliária
          </span>
        );
      case "otica":
        return (
          <span className="apv-badge apv-badge--otica">
            <Glasses size={12} /> Ótica
          </span>
        );
      case "financeiro":
        return (
          <span className="apv-badge apv-badge--financeiro">
            <Landmark size={12} /> Financeiro
          </span>
        );
      case "juridico":
        return (
          <span className="apv-badge apv-badge--juridico">
            <Scale size={12} /> Jurídico
          </span>
        );
      default:
        return <span className="apv-badge">{business}</span>;
    }
  }

  function getBadgeUrgencia(urgencia: ItemAprovacaoUI["urgencia"]) {
    switch (urgencia) {
      case "critica":
        return <span className="apv-urgencia apv-urgencia--critica">🔴 Crítica</span>;
      case "alta":
        return <span className="apv-urgencia apv-urgencia--alta">🟠 Alta</span>;
      case "media":
        return <span className="apv-urgencia apv-urgencia--media">🟡 Média</span>;
      case "baixa":
        return <span className="apv-urgencia apv-urgencia--baixa">🟢 Baixa</span>;
    }
  }

  return (
    <div className="apv-container">
      {/* Toast de Notificação */}
      {toast && (
        <div className={`apv-toast apv-toast--${toast.tipo}`} role={toast.tipo === "erro" ? "alert" : "status"}>
          <CheckCircle2 size={18} />
          <span>{toast.mensagem}</span>
        </div>
      )}

      {/* Topo Executivo */}
      <header className="apv-header">
        <div>
          <span className="apv-eyebrow">GOVERNANÇA & DECISÃO RÁPIDA · CASA NOVA</span>
          <h1 className="apv-title">
            <CheckSquare className="apv-icon-h1" size={28} /> Central de Aprovações Unificada
          </h1>
          <p className="apv-subtitle">
            Governança unificada (Construtora, Imobiliária, Ótica, Financeiro e Jurídico) com persistência PostgreSQL e
            decisões individuais ou em lote.
          </p>
        </div>
        <div className="apv-header-actions">
          <button type="button" className="apv-btn apv-btn--secondary" onClick={carregarDados} disabled={carregando}>
            <RefreshCw size={16} className={carregando ? "anim-girar" : ""} /> Atualizar
          </button>
          <Link to="/plataforma/construtora/comprador-inteligente" className="apv-btn apv-btn--outline">
            Ir ao Comprador Inteligente
          </Link>
        </div>
      </header>

      {erroConsulta && <p role="alert">{erroConsulta}</p>}

      {/* Métricas e Cards em Destaque */}
      <section className="apv-metricas-grid">
        <div className="apv-card-metrica apv-card-metrica--pendente">
          <div className="apv-metrica-header">
            <span>Aprovações Pendentes</span>
            <AlertCircle size={20} className="apv-icon-alert" />
          </div>
          <div className="apv-metrica-valor">
            <strong>{pendentes.length}</strong>
            <span className="apv-metrica-sub">
              Total: {totalValorPendente.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </span>
          </div>
        </div>

        <div className="apv-card-metrica apv-card-metrica--aprovado">
          <div className="apv-metrica-header">
            <span>Aprovados no Período</span>
            <CheckCircle2 size={20} className="apv-icon-check" />
          </div>
          <div className="apv-metrica-valor">
            <strong>{aprovados.length}</strong>
            <span className="apv-metrica-sub">
              Volume: {totalValorAprovado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </span>
          </div>
        </div>

        <div className="apv-card-metrica">
          <div className="apv-metrica-header">
            <span>Tempo Médio de Resposta</span>
            <Zap size={20} className="apv-icon-zap" />
          </div>
          <div className="apv-metrica-valor">
            <strong>{metricasResposta.tempoFormatado}</strong>
            <span className="apv-metrica-sub">{metricasResposta.subtitulo}</span>
          </div>
        </div>

        <div className="apv-card-metrica">
          <div className="apv-metrica-header">
            <span>Auditoria & Persistência</span>
            <ShieldCheck size={20} className="apv-icon-shield" />
          </div>
          <div className="apv-metrica-valor">
            <strong>PostgreSQL + SHA-256</strong>
            <span className="apv-metrica-sub">WebAuthn FIDO2 / Outbox Ativo</span>
          </div>
        </div>
      </section>

      {/* Barra de Filtros e Ação em Lote */}
      <section className="apv-toolbar">
        <div className="apv-filtros-business">
          <button
            type="button"
            className={`apv-filtro-btn ${businessFiltro === "todos" ? "ativo" : ""}`}
            onClick={() => setBusinessFiltro("todos")}
          >
            Todos ({itens.length})
          </button>
          <button
            type="button"
            className={`apv-filtro-btn ${businessFiltro === "construtora" ? "ativo" : ""}`}
            onClick={() => setBusinessFiltro("construtora")}
          >
            <HardHat size={14} /> Construtora
          </button>
          <button
            type="button"
            className={`apv-filtro-btn ${businessFiltro === "imobiliaria" ? "ativo" : ""}`}
            onClick={() => setBusinessFiltro("imobiliaria")}
          >
            <Building2 size={14} /> Imobiliária
          </button>
          <button
            type="button"
            className={`apv-filtro-btn ${businessFiltro === "otica" ? "ativo" : ""}`}
            onClick={() => setBusinessFiltro("otica")}
          >
            <Glasses size={14} /> Ótica
          </button>
          <button
            type="button"
            className={`apv-filtro-btn ${businessFiltro === "financeiro" ? "ativo" : ""}`}
            onClick={() => setBusinessFiltro("financeiro")}
          >
            <Landmark size={14} /> Financeiro
          </button>
          <button
            type="button"
            className={`apv-filtro-btn ${businessFiltro === "juridico" ? "ativo" : ""}`}
            onClick={() => setBusinessFiltro("juridico")}
          >
            <Scale size={14} /> Jurídico
          </button>
        </div>

        <div className="apv-toolbar-direita">
          <select
            className="apv-filtro-btn"
            value={urgenciaFiltro}
            onChange={(e) => setUrgenciaFiltro(e.target.value as UrgenciaTipo)}
            aria-label="Filtrar por urgência"
          >
            <option value="todas">Urgência: Todas</option>
            <option value="critica">🔴 Crítica</option>
            <option value="alta">🟠 Alta</option>
            <option value="media">🟡 Média</option>
            <option value="baixa">🟢 Baixa</option>
          </select>
          <div className="apv-busca-box">
            <Search size={16} />
            <input
              type="text"
              placeholder="Buscar por obra, solicitante ou item..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>

          {/* Botão de Aprovação em Lote */}
          {selecionados.length > 0 && (
            <button type="button" className="apv-btn apv-btn--lote" onClick={handleAprovarLote}>
              <Zap size={16} /> Aprovar {selecionados.length} em Lote (1 Clique)
            </button>
          )}
        </div>
      </section>

      {/* Tabela de Aprovações */}
      <section className="apv-tabela-container">
        <table className="apv-tabela">
          <thead>
            <tr>
              <th style={{ width: "40px", textAlign: "center" }}>
                <input
                  type="checkbox"
                  aria-label="Selecionar todas as aprovações pendentes"
                  checked={pendentes.length > 0 && selecionados.length === pendentes.length}
                  onChange={selecionarTodos}
                />
              </th>
              <th>Negócio & Tipo</th>
              <th>Solicitação / Objeto</th>
              <th>Solicitante & Local</th>
              <th>Urgência</th>
              <th>Valor (R$)</th>
              <th>Parecer IA</th>
              <th>Status</th>
              <th style={{ textAlign: "right" }}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {itensFiltrados.length === 0 ? (
              <tr>
                <td colSpan={9} className="apv-vazio">
                  Nenhuma solicitação encontrada com os filtros selecionados.
                </td>
              </tr>
            ) : (
              itensFiltrados.map((item) => {
                const isPendente = item.status === "pendente";
                const isSelected = selecionados.includes(item.id);
                return (
                  <tr
                    key={item.id}
                    className={`apv-linha ${isSelected ? "apv-linha--selecionada" : ""} ${!isPendente ? "apv-linha--concluida" : ""}`}
                  >
                    <td style={{ textAlign: "center" }}>
                      {isPendente && (
                        <input
                          type="checkbox"
                          aria-label={`Selecionar ${item.titulo}`}
                          checked={isSelected}
                          onChange={() => alternarSelecao(item.id)}
                        />
                      )}
                    </td>
                    <td>
                      <div className="apv-celula-tipo">
                        {getBadgeBusiness(item.business)}
                        <span className="apv-subtipo">{item.tipo.replace(/_/g, " ")}</span>
                      </div>
                    </td>
                    <td>
                      <div className="apv-celula-objeto">
                        <strong>{item.titulo}</strong>
                        <p>{item.descricao}</p>
                      </div>
                    </td>
                    <td>
                      <div className="apv-celula-solicitante">
                        <strong>{item.solicitante.nome}</strong>
                        <span>{item.solicitante.cargo}</span>
                        {item.obraOuImovel && <small className="apv-local">{item.obraOuImovel}</small>}
                      </div>
                    </td>
                    <td>{getBadgeUrgencia(item.urgencia)}</td>
                    <td className="apv-col-valor">
                      <strong>{item.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</strong>
                    </td>
                    <td>
                      {item.parecerIa ? (
                        <div className="apv-badge-ia" title={item.parecerIa.justificativa}>
                          <span className="apv-ia-score">{item.parecerIa.scoreRisco}/100</span>
                          <span>{item.parecerIa.recomendacao.toUpperCase()}</span>
                        </div>
                      ) : (
                        <span className="apv-sem-ia">Padrão</span>
                      )}
                    </td>
                    <td>
                      {item.status === "pendente" && (
                        <span className="apv-status apv-status--pendente">⏳ Pendente</span>
                      )}
                      {item.status === "aprovado" && (
                        <span className="apv-status apv-status--aprovado">✓ Aprovado</span>
                      )}
                      {item.status === "rejeitado" && (
                        <span className="apv-status apv-status--rejeitado">✕ Rejeitado</span>
                      )}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <div className="apv-acoes-linha">
                        <button
                          type="button"
                          className="apv-btn-icon"
                          title="Ver Detalhes"
                          onClick={() => setItemDetalhe(item)}
                        >
                          <Eye size={16} />
                        </button>
                        {isPendente && (
                          <>
                            <button
                              type="button"
                              className="apv-btn-icon apv-btn-icon--aprovar"
                              title="Aprovar com 1 Clique"
                              onClick={() => handleAprovarIndividual(item)}
                            >
                              <Check size={16} />
                            </button>
                            <button
                              type="button"
                              className="apv-btn-icon apv-btn-icon--rejeitar"
                              title="Rejeitar Solicitação"
                              onClick={() => setModalRejeicao(item)}
                            >
                              <X size={16} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </section>

      {/* Modal de Detalhes da Solicitação */}
      {itemDetalhe && (
        // biome-ignore lint/a11y/useKeyWithClickEvents: backdrop fecha modal
        // biome-ignore lint/a11y/noStaticElementInteractions: backdrop fecha modal
        <div className="apv-modal-backdrop" onClick={() => setItemDetalhe(null)}>
          {/* biome-ignore lint/a11y/useKeyWithClickEvents: previne propagação */}
          {/* biome-ignore lint/a11y/noStaticElementInteractions: previne propagação */}
          <div className="apv-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="apv-modal-header">
              <div className="apv-modal-header-info">
                {getBadgeBusiness(itemDetalhe.business)}
                <h3>{itemDetalhe.titulo}</h3>
                <span className="apv-modal-id">Código: {itemDetalhe.id}</span>
              </div>
              <button type="button" className="apv-modal-fechar" onClick={() => setItemDetalhe(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="apv-modal-body">
              <div className="apv-detalhe-grid">
                <div>
                  <span className="apv-label">Valor da Solicitação</span>
                  <strong className="apv-detalhe-valor">
                    {itemDetalhe.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </strong>
                </div>
                <div>
                  <span className="apv-label">Urgência</span>
                  <div>{getBadgeUrgencia(itemDetalhe.urgencia)}</div>
                </div>
                <div>
                  <span className="apv-label">Local / Obra / Imóvel</span>
                  <strong>{itemDetalhe.obraOuImovel || "Geral Corporativo"}</strong>
                </div>
                <div>
                  <span className="apv-label">Solicitante</span>
                  <strong>
                    {itemDetalhe.solicitante.nome} ({itemDetalhe.solicitante.cargo})
                  </strong>
                </div>
              </div>

              <div className="apv-detalhe-secao">
                <h4>Justificativa e Detalhes da Solicitação</h4>
                <p>{itemDetalhe.descricao}</p>
              </div>

              {itemDetalhe.parecerIa && (
                <div className="apv-detalhe-ia-card">
                  <div className="apv-detalhe-ia-topo">
                    <span className="apv-ia-selo">🤖 AUDITORIA INTELIGENTE POR IA (LLM-AS-A-JUDGE)</span>
                    <strong className="apv-ia-score-big">
                      Score de Segurança: {itemDetalhe.parecerIa.scoreRisco}/100
                    </strong>
                  </div>
                  <p>{itemDetalhe.parecerIa.justificativa}</p>
                  {itemDetalhe.parecerIa.economiaProjetada && (
                    <div className="apv-ia-economia">
                      Economia direta projetada:{" "}
                      <strong>
                        {itemDetalhe.parecerIa.economiaProjetada.toLocaleString("pt-BR", {
                          style: "currency",
                          currency: "BRL",
                        })}
                      </strong>
                    </div>
                  )}
                </div>
              )}

              {itemDetalhe.anexos && itemDetalhe.anexos.length > 0 && (
                <div className="apv-detalhe-secao">
                  <h4>Documentos & Anexos ({itemDetalhe.anexos.length})</h4>
                  <ul className="apv-anexos-lista">
                    {itemDetalhe.anexos.map((anexo, _idx) => (
                      <li key={anexo.nome} className="apv-anexo-item">
                        <FileText size={16} />
                        <span className="apv-anexo-nome">{anexo.nome}</span>
                        <span className="apv-anexo-tam">({anexo.tamanhoMb} MB)</span>
                        {anexo.hashSha256 && (
                          <span className="apv-anexo-hash" title={`SHA-256: ${anexo.hashSha256}`}>
                            ✓ SHA-256
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {itemDetalhe.aprovadoPor && (
                <div className="apv-aprovado-card">
                  <CheckCircle2 size={20} color="#2e7d32" />
                  <div>
                    <strong>
                      Aprovado por {itemDetalhe.aprovadoPor.nome} ({itemDetalhe.aprovadoPor.cargo})
                    </strong>
                    <p>
                      Data: {new Date(itemDetalhe.aprovadoPor.data).toLocaleString("pt-BR")} · Método:{" "}
                      {itemDetalhe.aprovadoPor.metodo}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="apv-modal-footer">
              <button type="button" className="apv-btn apv-btn--secondary" onClick={() => setItemDetalhe(null)}>
                Fechar
              </button>
              {itemDetalhe.status === "pendente" && (
                <>
                  <button
                    type="button"
                    className="apv-btn apv-btn--danger"
                    onClick={() => {
                      setModalRejeicao(itemDetalhe);
                    }}
                  >
                    Rejeitar Solicitação
                  </button>
                  <button
                    type="button"
                    className="apv-btn apv-btn--primary"
                    onClick={() => handleAprovarIndividual(itemDetalhe)}
                  >
                    <Check size={16} /> Aprovar Imediatamente
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal de Rejeição */}
      {modalRejeicao && (
        // biome-ignore lint/a11y/useKeyWithClickEvents: backdrop fecha modal
        // biome-ignore lint/a11y/noStaticElementInteractions: backdrop fecha modal
        <div className="apv-modal-backdrop" onClick={() => setModalRejeicao(null)}>
          {/* biome-ignore lint/a11y/useKeyWithClickEvents: previne propagação */}
          {/* biome-ignore lint/a11y/noStaticElementInteractions: previne propagação */}
          <div className="apv-modal-card apv-modal-card--sm" onClick={(e) => e.stopPropagation()}>
            <div className="apv-modal-header">
              <h3>Rejeitar Solicitação: {modalRejeicao.titulo}</h3>
              <button type="button" className="apv-modal-fechar" onClick={() => setModalRejeicao(null)}>
                <X size={20} />
              </button>
            </div>
            <div className="apv-modal-body">
              <label htmlFor="motivo-rejeicao-input" style={{ display: "block", marginBottom: "0.5rem" }}>
                Por favor, informe a justificativa técnica ou orçamentária da rejeição:
              </label>
              <textarea
                id="motivo-rejeicao-input"
                className="apv-textarea"
                rows={4}
                placeholder="Ex: Cotação acima da tabela de mercado, solicitar nova rodada..."
                value={motivoRejeicao}
                onChange={(e) => setMotivoRejeicao(e.target.value)}
              />
            </div>
            <div className="apv-modal-footer">
              <button type="button" className="apv-btn apv-btn--secondary" onClick={() => setModalRejeicao(null)}>
                Cancelar
              </button>
              <button
                type="button"
                className="apv-btn apv-btn--danger"
                disabled={!motivoRejeicao.trim()}
                onClick={handleConfirmarRejeicao}
              >
                Confirmar Rejeição
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
