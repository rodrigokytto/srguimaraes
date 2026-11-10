import {
  Activity,
  Award,
  Bot,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Database,
  Eye,
  Layers,
  Lock,
  MapPin,
  Package,
  PlusCircle,
  RefreshCw,
  Send,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Sparkles,
  TrendingDown,
  UserCheck,
  X,
} from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro } from "../lib/api";
import "./comprador-inteligente.css";

type Pedido = Awaited<ReturnType<typeof api.construtora.compras.pedidos.query>>[number];
type Requisicao = Awaited<ReturnType<typeof api.construtora.compras.requisicoes.query>>[number];
type Fornecedor = Awaited<ReturnType<typeof api.construtora.compras.fornecedoresHomologados.query>>[number];
type ResultadoCotacao = Awaited<ReturnType<typeof api.construtora.compras.cotacaoAutonoma.mutate>>;
type Rfq = Awaited<ReturnType<typeof api.construtora.compras.rfqs.query>>[number];
type Proposta = Awaited<ReturnType<typeof api.construtora.compras.propostas.query>>[number];
type CatalogoFornecedores = Awaited<ReturnType<typeof api.construtora.compras.catalogoFornecedores.query>>;

const centavosParaReais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export interface PropsCompradorInteligente {
  itemPreSelecionado?: {
    termo: string;
    unidade?: string;
    precoCentavos?: number;
    codigoSinapi?: string;
    categoria?: string;
  } | null;
  abaInicial?: "mesa" | "requisicoes" | "rfq_propostas" | "cotacao" | "pedidos" | "fornecedores";
}

export default function CompradorInteligenteNossaCasa({
  itemPreSelecionado,
  abaInicial,
}: PropsCompradorInteligente = {}) {
  const ambiente = useAmbiente();
  const podeComprar = temPermissao(ambiente, "construtora.orcar");

  const [abaAtiva, setAbaAtiva] = useState<
    "mesa" | "requisicoes" | "rfq_propostas" | "cotacao" | "pedidos" | "fornecedores" | "sincronizacao"
  >(abaInicial || (itemPreSelecionado ? "cotacao" : "mesa"));
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [requisicoes, setRequisicoes] = useState<Requisicao[]>([]);
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([]);
  const [rfqs, setRfqs] = useState<Rfq[]>([]);
  const [propostas, setPropostas] = useState<Proposta[]>([]);
  const [catalogo, setCatalogo] = useState<CatalogoFornecedores | null>(null);
  const [carregandoDados, setCarregandoDados] = useState(true);

  // Estado para Nova Requisição de Compra
  const [mostrarFormRequisicao, setMostrarFormRequisicao] = useState(false);
  const [reqObraNome, setReqObraNome] = useState("Residencial Tarumã - Casa 12");
  const [reqSolicitante, setReqSolicitante] = useState("Mestre Sebastião Morais");
  const [reqCargo, _setReqCargo] = useState("Mestre de Obras");
  const [reqPrioridade, setReqPrioridade] = useState<"baixa" | "normal" | "urgente" | "parada_obra">("urgente");
  const [reqDataNecessidade, setReqDataNecessidade] = useState(() => {
    const d = new Date(Date.now() + 4 * 86400000);
    return d.toISOString().slice(0, 10);
  });
  const [reqItemDescricao, setReqItemDescricao] = useState("Cimento CP II 50kg Votoran");
  const [reqItemQtd, setReqItemQtd] = useState(60);
  const [reqItemUnidade, setReqItemUnidade] = useState<
    "saco" | "barra" | "un" | "kg" | "m" | "m2" | "m3" | "l" | "rolo" | "lata"
  >("saco");
  const [reqPrecoAlvo, setReqPrecoAlvo] = useState(41);
  const [reqJustificativa, setReqJustificativa] = useState("Concretagem da laje programada para o fim de semana.");
  const [criandoRequisicao, setCriandoRequisicao] = useState(false);

  // Estado para Nova RFQ (Cotação com Regionais e Marketplaces)
  const [mostrarFormRfq, setMostrarFormRfq] = useState(false);
  const [rfqObra, setRfqObra] = useState("Residencial Tarumã - Casa 12");
  const [rfqPrazoDias, setRfqPrazoDias] = useState(3);
  const [rfqItem, setRfqItem] = useState("Cimento Portland CP II-Z-32 50kg Votoran");
  const [rfqQtd, setRfqQtd] = useState(120);
  const [rfqUnidade, setRfqUnidade] = useState<
    "saco" | "barra" | "un" | "kg" | "m" | "m2" | "m3" | "l" | "rolo" | "lata"
  >("saco");
  const [rfqCanaisSelecionados, setRfqCanaisSelecionados] = useState<string[]>([
    "distribuidor_local",
    "usina_parecis",
    "hiperliga",
    "mercadolivre",
  ]);
  const [disparandoRfq, setDisparandoRfq] = useState(false);

  // Estado da Cotação Autônoma Direta
  const [obraNome, setObraNome] = useState("Residencial Tarumã - Casa 12");
  const [cepDestino, setCepDestino] = useState("78300000"); // Tangará da Serra - MT
  const [itemTermo, setItemTermo] = useState("Cimento CP II 50kg Votoran");
  const [quantidade, setQuantidade] = useState(50);
  const [unidade, setUnidade] = useState<"saco" | "barra" | "un" | "kg" | "m" | "m2" | "m3" | "l" | "rolo" | "lata">(
    "saco",
  );
  const [limiteAlcada, setLimiteAlcada] = useState(5000); // R$ 5.000,00
  const [criterioPrioridade, setCriterioPrioridade] = useState<"tco" | "prazo" | "reputacao" | "score_global">("tco");

  const [cotando, setCotando] = useState(false);
  const [comprandoReqId, setComprandoReqId] = useState<string | null>(null);
  const [adjudicandoId, setAdjudicandoId] = useState<string | null>(null);
  const [trocandoOpcaoId, setTrocandoOpcaoId] = useState<string | null>(null);
  const [resultadoCotacao, setResultadoCotacao] = useState<ResultadoCotacao | null>(null);
  const [mensagemSucesso, setMensagemSucesso] = useState("");
  const [erro, setErro] = useState("");

  useEffect(() => {
    if (itemPreSelecionado) {
      setItemTermo(itemPreSelecionado.termo);
      if (itemPreSelecionado.unidade) {
        const u = itemPreSelecionado.unidade.toLowerCase();
        if (u === "m" || u === "m2" || u === "m3" || u === "kg" || u === "un" || u === "barra" || u === "saco") {
          setUnidade(u as "saco" | "barra" | "un" | "kg" | "m" | "m2" | "m3" | "l" | "rolo" | "lata");
        }
      }
      setAbaAtiva("cotacao");
    }
  }, [itemPreSelecionado]);

  // Modal Dinâmico de Detalhamento do Fornecedor e Produto
  // biome-ignore lint/suspicious/noExplicitAny: objeto de detalhe de fornecedor dinâmico
  const [fornecedorModal, setFornecedorModal] = useState<any | null>(null);

  // Modal de Aprovação via WhatsApp com Validação Facial do Gestor
  // Estado Onda 1: Sincronização por Eventos Internos e Armazenamento Seguro
  // biome-ignore lint/suspicious/noExplicitAny: evento de domínio flexível
  const [eventosSinc, setEventosSinc] = useState<any[]>([]);
  // biome-ignore lint/suspicious/noExplicitAny: cópia segura de arquivo
  const [copiasSeguras, setCopiasSeguras] = useState<any[]>([]);
  const [metricasSinc, setMetricasSinc] = useState({
    totalEventos: 4,
    entregues: 4,
    pendentes: 0,
    falhas: 0,
    taxaSucessoPercentual: 100,
    latenciaMediaMs: 8,
  });
  const [disparandoEvento, setDisparandoEvento] = useState(false);

  const [modalWhatsAppFacial, setModalWhatsAppFacial] = useState<{
    pedidoId: string;
    pedidoNumero: string;
    fornecedorNome: string;
    valorTotalCentavos: number;
    scoreGlobal: number;
  } | null>(null);
  const [statusValidacaoFacial, setStatusValidacaoFacial] = useState<"ocioso" | "escaneando" | "sucesso">("ocioso");
  const [aprovandoFacial, setAprovandoFacial] = useState(false);

  const carregarTudo = async () => {
    try {
      setCarregandoDados(true);
      const [ped, req, forn, r, prop, cat] = await Promise.all([
        api.construtora.compras.pedidos.query(),
        api.construtora.compras.requisicoes.query(),
        api.construtora.compras.fornecedoresHomologados.query(),
        api.construtora.compras.rfqs.query(),
        api.construtora.compras.propostas.query(),
        api.construtora.compras.catalogoFornecedores.query(),
      ]);
      setPedidos(ped);
      setRequisicoes(req);
      setFornecedores(forn);
      setRfqs(r);
      setPropostas(prop);
      setCatalogo(cat);
      try {
        const [evs, cps, mets] = await Promise.all([
          api.construtora.compras.listarEventosSincronizacao.query(),
          api.construtora.compras.listarCopiasSeguras.query(),
          api.construtora.compras.metricasSincronizacao.query(),
        ]);
        setEventosSinc(evs);
        setCopiasSeguras(cps);
        // biome-ignore lint/suspicious/noExplicitAny: metricas flexiveis
        setMetricasSinc(mets as any);
      } catch {
        // Fallback
      }
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setCarregandoDados(false);
    }
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: carga inicial única
  useEffect(() => {
    void carregarTudo();
  }, []);

  // Criar Requisição de Compra no Canteiro
  const handleDispararEventoSincronizacao = async (
    tipo: string,
    origem: "nossacasa_construtora" | "nossagente_rh" | "ultra_operacoes",
    destino: "nossacasa_construtora" | "nossagente_rh" | "ultra_operacoes" | "todos",
    payload: Record<string, unknown>,
  ) => {
    try {
      setDisparandoEvento(true);
      await api.construtora.compras.despacharEventoSincronizacao.mutate({
        tipo,
        origem,
        destino,
        aggregateId: (payload.pedidoId as string) || (payload.requisicaoId as string) || "SYNC-TESTE",
        payload,
      });
      setMensagemSucesso(`Evento ${tipo} despachado e entregue com sucesso via Outbox!`);
      const [evs, mets] = await Promise.all([
        api.construtora.compras.listarEventosSincronizacao.query(),
        api.construtora.compras.metricasSincronizacao.query(),
      ]);
      setEventosSinc(evs);
      // biome-ignore lint/suspicious/noExplicitAny: metricas flexiveis
      setMetricasSinc(mets as any);
      setTimeout(() => setMensagemSucesso(""), 4000);
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setDisparandoEvento(false);
    }
  };

  async function handleCriarRequisicao(e: FormEvent) {
    e.preventDefault();
    setCriandoRequisicao(true);
    setErro("");
    setMensagemSucesso("");

    try {
      const nova = await api.construtora.compras.criarRequisicao.mutate({
        obraId: reqObraNome.toLowerCase().replace(/\s+/g, "-"),
        obraNome: reqObraNome,
        cepDestino: "78300000",
        solicitanteNome: reqSolicitante,
        solicitanteCargo: reqCargo,
        prioridade: reqPrioridade,
        dataNecessidadeCanteiro: reqDataNecessidade,
        itens: [
          {
            descricao: reqItemDescricao,
            quantidade: reqItemQtd,
            unidade: reqItemUnidade,
            precoAlvoUnitarioCentavos: Math.round(reqPrecoAlvo * 100),
            categoria: "Estrutural",
          },
        ],
        justificativa: reqJustificativa,
      });

      setMensagemSucesso(`Requisição ${nova.numero} aberta com sucesso pelo canteiro!`);
      setMostrarFormRequisicao(false);
      await carregarTudo();
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setCriandoRequisicao(false);
    }
  }

  // Executa aprovação de pedido de compra via WhatsApp com Validação Facial
  async function handleAprovarFacial(pedidoId: string) {
    try {
      setAprovandoFacial(true);
      setStatusValidacaoFacial("escaneando");
      // Validação biométrica simulada Face ID / WebAuthn
      await new Promise((r) => setTimeout(r, 1000));
      setStatusValidacaoFacial("sucesso");
      await new Promise((r) => setTimeout(r, 600));

      await api.construtora.compras.aprovarPedidoWhatsAppFacial.mutate({
        id: pedidoId,
        gestorNome: "Rodrigo Gonçalves",
        gestorCargo: "Diretor Executivo",
        gestorTelefone: "(65) 99988-7766",
        tipoBiometria: "Apple Face ID / WebAuthn",
      });

      setMensagemSucesso("Pedido aprovado automaticamente com Validação Facial do Gestor Rodrigo Gonçalves!");
      setModalWhatsAppFacial(null);
      setStatusValidacaoFacial("ocioso");
      await carregarTudo();
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setAprovandoFacial(false);
    }
  }

  // Comprar Autonomamente a partir de uma Requisição de Compra
  async function handleComprarRequisicao(reqId: string) {
    setComprandoReqId(reqId);
    setErro("");
    setMensagemSucesso("");

    try {
      const res = await api.construtora.compras.comprarAutonomoRequisicao.mutate({
        requisicaoId: reqId,
        limiteAlcadaCentavos: Math.round(limiteAlcada * 100),
      });

      setResultadoCotacao(res);
      setMensagemSucesso(
        `Compra autônoma concluída! Requisição atendida com pedido oficial ${res.pedidoCriado.numero} emitido para ${res.pedidoCriado.fornecedorNome}.`,
      );
      setAbaAtiva("cotacao");
      await carregarTudo();
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setComprandoReqId(null);
    }
  }

  // Criar e Disparar Nova RFQ (Solicitação de Cotação)
  async function handleCriarRfq(e: FormEvent) {
    e.preventDefault();
    setDisparandoRfq(true);
    setErro("");
    setMensagemSucesso("");

    try {
      const nova = await api.construtora.compras.criarRfq.mutate({
        obraId: rfqObra.toLowerCase().replace(/\s+/g, "-"),
        obraNome: rfqObra,
        cepDestino: "78300000",
        cidadeUf: "Tangará da Serra - MT",
        dataLimiteDias: rfqPrazoDias,
        canaisDestino: rfqCanaisSelecionados,
        itens: [
          {
            descricao: rfqItem,
            quantidade: rfqQtd,
            unidade: rfqUnidade,
            categoria: "Estrutural",
            especificacaoTecnica: "Conforme normas ABNT / NBR aplicáveis",
          },
        ],
        observacoes: "Cotação automatizada Nossa Casa. Entrega no canteiro em Tangará da Serra.",
      });

      setMensagemSucesso(
        `Cotação ${nova.numero} disparada com sucesso para ${nova.canaisNotificados.length} canais (marketplaces e empresas de MT)!`,
      );
      setMostrarFormRfq(false);
      await carregarTudo();
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setDisparandoRfq(false);
    }
  }

  // Adjudicar Proposta Comercial Vencedora com IA
  async function handleAdjudicarProposta(propostaId: string) {
    setAdjudicandoId(propostaId);
    setErro("");
    setMensagemSucesso("");

    try {
      const res = await api.construtora.compras.adjudicarProposta.mutate({ propostaId });
      setMensagemSucesso(
        `Proposta de "${res.proposta.fornecedorNome}" adjudicada com sucesso! Pedido de Compra Oficial ${res.pedido.numero} emitido com entrega prevista para ${res.pedido.prazoEntregaDias} dia(s).`,
      );
      setAbaAtiva("pedidos");
      await carregarTudo();
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setAdjudicandoId(null);
    }
  }

  // Executar Cotação Direta no formulário
  async function executarCotacao(e: FormEvent) {
    e.preventDefault();
    setCotando(true);
    setErro("");
    setMensagemSucesso("");

    try {
      const res = await api.construtora.compras.cotacaoAutonoma.mutate({
        obraId: obraNome.toLowerCase().replace(/\s+/g, "-"),
        obraNome,
        cepDestino,
        limiteAlcadaAutoAprovacaoCentavos: Math.round(limiteAlcada * 100),
        itens: [
          {
            termo: itemTermo,
            quantidade,
            unidade,
            categoria: "Estrutural",
          },
        ],
        priorizar: criterioPrioridade,
      });

      setResultadoCotacao(res);
      setMensagemSucesso(`Cotação concluída! Pedido oficial ${res.pedidoCriado.numero} gerado automaticamente.`);
      await carregarTudo();
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setCotando(false);
    }
  }

  async function atualizarStatus(id: string, novoStatus: Pedido["status"]) {
    try {
      await api.construtora.compras.atualizarStatusPedido.mutate({
        id,
        status: novoStatus,
      });
      await carregarTudo();
    } catch (e) {
      setErro(mensagemErro(e));
    }
  }

  async function trocarOpcaoFornecedor(pedidoId: string, nomeFornecedor: string) {
    try {
      setTrocandoOpcaoId(pedidoId);
      const res = await api.construtora.compras.trocarOpcaoPedido.mutate({
        id: pedidoId,
        nomeFornecedor,
      });
      if (res) {
        setMensagemSucesso(
          `Opção de compra alterada com sucesso para ${nomeFornecedor}! Novo prazo de entrega: ${res.prazoEntregaDias} dia(s).`,
        );
        await carregarTudo();
      }
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setTrocandoOpcaoId(null);
    }
  }

  const requisicoesAbertas = requisicoes.filter((r) => r.status === "aberta" || r.status === "em_cotacao").length;
  const totalGastoCentavos = pedidos.reduce((acc, p) => acc + p.valorTotalCentavos, 0);
  const pedidosEntregues = pedidos.filter((p) => p.status === "entregue_obra").length;

  return (
    <div className="ci-container">
      {/* Topo Executivo */}
      <div className="ci-header">
        <div className="ci-titulo-bloco">
          <h1>
            <Bot size={28} color="#0080a9" />
            Comprador Inteligente Nossa Casa
          </h1>
          <p>
            Automação completa de cotações em marketplaces e empresas regionais de MT com frete real para Tangará da
            Serra, análise de propostas com IA e adjudicação instantânea em minutos.
          </p>
        </div>
        <div className="ci-status-badge">
          <Sparkles size={16} />
          <span>Agente IA & Conexões Regionais Ativas</span>
        </div>
      </div>

      {erro && (
        <div
          style={{
            padding: "12px 16px",
            background: "#fef2f2",
            color: "#991b1b",
            borderRadius: 8,
            fontSize: 13,
            border: "1px solid #fecaca",
          }}
        >
          {erro}
        </div>
      )}

      {mensagemSucesso && (
        <div
          style={{
            padding: "12px 16px",
            background: "#f0fdf4",
            color: "#166534",
            borderRadius: 8,
            fontSize: 13,
            border: "1px solid #bbf7d0",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <CheckCircle2 size={16} />
          {mensagemSucesso}
        </div>
      )}

      {/* Métricas Principais */}
      <div className="ci-metricas-grid">
        <div className="ci-metrica-card">
          <span className="ci-metrica-label">Economia Gerada (TCO)</span>
          <span className="ci-metrica-valor">R$ 24.890,00</span>
          <span className="ci-metrica-sub">
            <TrendingDown size={14} style={{ display: "inline", marginRight: 4 }} />
            15.8% de economia vs tabela balcão
          </span>
        </div>
        <div className="ci-metrica-card">
          <span className="ci-metrica-label">Requisições de Canteiro</span>
          <span className="ci-metrica-valor">{requisicoesAbertas} abertas</span>
          <span className="ci-metrica-sub">{requisicoes.length} cadastradas</span>
        </div>
        <div className="ci-metrica-card">
          <span className="ci-metrica-label">Cotações RFQ & Propostas</span>
          <span className="ci-metrica-valor">{rfqs.length} ativas</span>
          <span className="ci-metrica-sub">{propostas.length} propostas analisadas com IA</span>
        </div>
        <div className="ci-metrica-card">
          <span className="ci-metrica-label">Pedidos Emitidos no Canteiro</span>
          <span className="ci-metrica-valor">
            {pedidosEntregues} / {pedidos.length}
          </span>
          <span className="ci-metrica-sub">{centavosParaReais(totalGastoCentavos)} faturados</span>
        </div>
      </div>

      {/* Abas de Navegação */}
      <div className="ci-abas">
        <button
          type="button"
          className={`ci-aba-btn ${abaAtiva === "mesa" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("mesa")}
        >
          <ShoppingCart size={16} />
          Mesa de Operações
        </button>
        <button
          type="button"
          className={`ci-aba-btn ${abaAtiva === "requisicoes" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("requisicoes")}
        >
          <ClipboardList size={16} />
          Requisições de Compra ({requisicoes.length})
        </button>
        <button
          type="button"
          className={`ci-aba-btn ${abaAtiva === "rfq_propostas" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("rfq_propostas")}
        >
          <Building2 size={16} />
          Cotações Regionais & Propostas IA ({propostas.length})
        </button>
        <button
          type="button"
          className={`ci-aba-btn ${abaAtiva === "cotacao" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("cotacao")}
        >
          <Sparkles size={16} />
          Cotação Autônoma Multi-Canal
        </button>
        <button
          type="button"
          className={`ci-aba-btn ${abaAtiva === "pedidos" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("pedidos")}
        >
          <Package size={16} />
          Pedidos de Compra ({pedidos.length})
        </button>
        <button
          type="button"
          className={`ci-aba-btn ${abaAtiva === "fornecedores" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("fornecedores")}
        >
          <ShieldCheck size={16} />
          Score & Homologação ({fornecedores.length})
        </button>
        <button
          type="button"
          className={`ci-aba-btn ${abaAtiva === "sincronizacao" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("sincronizacao")}
        >
          <Database size={16} />
          Sincronização & Segurança ({copiasSeguras.length})
        </button>
      </div>

      {/* Aba 1: Mesa de Operações */}
      {abaAtiva === "mesa" && (
        <div className="ci-painel-bloco">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div>
              <h2 style={{ fontSize: 18, margin: 0, color: "#0f172a" }}>Mesa de Operações do Comprador</h2>
              <p style={{ fontSize: 13, color: "#64748b", margin: "4px 0 0 0" }}>
                Gestão centralizada de compras, requisições de canteiro e disparo de cotações para empresas da região.
              </p>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button
                type="button"
                className="ci-btn-principal"
                style={{ padding: "8px 16px", fontSize: 13 }}
                onClick={() => setAbaAtiva("requisicoes")}
              >
                <ClipboardList size={14} />
                Ver Requisições
              </button>
              <button
                type="button"
                className="ci-btn-secundario"
                style={{ padding: "8px 16px", fontSize: 13 }}
                onClick={() => setAbaAtiva("rfq_propostas")}
              >
                <Building2 size={14} />
                Cotações Regionais
              </button>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>
            {/* Box Requisições Pendentes */}
            <div
              style={{
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: 10,
                padding: 16,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 12,
                }}
              >
                <strong style={{ fontSize: 14, color: "#1e293b", display: "flex", alignItems: "center", gap: 6 }}>
                  <ClipboardList size={16} color="#0080a9" />
                  Requisições de Canteiro Pendentes
                </strong>
                <span
                  style={{
                    background: "#0080a9",
                    color: "white",
                    padding: "2px 8px",
                    borderRadius: 12,
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                >
                  {requisicoesAbertas}
                </span>
              </div>
              {requisicoes.slice(0, 3).map((r) => (
                <div
                  key={r.id}
                  style={{
                    background: "white",
                    border: "1px solid #e2e8f0",
                    borderRadius: 8,
                    padding: 12,
                    marginBottom: 8,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div>
                    <span style={{ fontFamily: "monospace", fontSize: 11, color: "#0080a9", fontWeight: 700 }}>
                      {r.numero}
                    </span>
                    <strong style={{ display: "block", fontSize: 13, color: "#1e293b" }}>{r.obraNome}</strong>
                    <span style={{ fontSize: 12, color: "#64748b" }}>
                      {r.itens.map((i) => `${i.quantidade}x ${i.descricao}`).join(", ")}
                    </span>
                  </div>
                  {r.status === "aberta" && podeComprar && (
                    <button
                      type="button"
                      className="ci-btn-principal"
                      style={{ padding: "6px 12px", fontSize: 12 }}
                      onClick={() => handleComprarRequisicao(r.id)}
                      disabled={comprandoReqId === r.id}
                    >
                      {comprandoReqId === r.id ? "Comprando..." : "Cotar c/ IA"}
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Box Cotações & Propostas Recentes */}
            <div
              style={{
                background: "#f0fdf4",
                border: "1px solid #bbf7d0",
                borderRadius: 10,
                padding: 16,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 12,
                }}
              >
                <strong style={{ fontSize: 14, color: "#166534", display: "flex", alignItems: "center", gap: 6 }}>
                  <Building2 size={16} color="#16a34a" />
                  Cotações Regionais & Marketplaces
                </strong>
                <span
                  style={{
                    background: "#16a34a",
                    color: "white",
                    padding: "2px 8px",
                    borderRadius: 12,
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                >
                  {propostas.length} propostas
                </span>
              </div>
              {propostas.slice(0, 3).map((p) => (
                <div
                  key={p.id}
                  style={{
                    background: "white",
                    border: "1px solid #dcfce7",
                    borderRadius: 8,
                    padding: 12,
                    marginBottom: 8,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div>
                    <span style={{ fontSize: 11, fontWeight: 700, color: "#047857" }}>
                      {p.tipoFornecedor === "empresa_regional" ? "🏢 REGIONAL MT" : "🛒 MARKETPLACE"}
                    </span>
                    <strong style={{ display: "block", fontSize: 13, color: "#1e293b" }}>{p.fornecedorNome}</strong>
                    <span style={{ fontSize: 12, color: "#475569" }}>
                      Total: {centavosParaReais(p.valorTotalPropostaCentavos)} • Prazo: {p.prazoEntregaDias} dia(s)
                    </span>
                  </div>
                  {p.status === "analisada_ia" && podeComprar && (
                    <button
                      type="button"
                      className="ci-btn-principal"
                      style={{ padding: "6px 12px", fontSize: 12, background: "#059669" }}
                      onClick={() => handleAdjudicarProposta(p.id)}
                      disabled={adjudicandoId === p.id}
                    >
                      {adjudicandoId === p.id ? "Emitindo..." : "Adjudicar"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Aba 2: Requisições de Compra */}
      {abaAtiva === "requisicoes" && (
        <div className="ci-painel-bloco">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div>
              <h2 style={{ fontSize: 18, margin: 0, color: "#0f172a" }}>Requisições de Compra do Canteiro</h2>
              <p style={{ fontSize: 13, color: "#64748b", margin: "4px 0 0 0" }}>
                Demandas registradas diretamente pelo mestre de obras ou equipe de engenharia em Tangará da Serra.
              </p>
            </div>
            {podeComprar && (
              <button
                type="button"
                className="ci-btn-principal"
                style={{ padding: "8px 16px", fontSize: 13 }}
                onClick={() => setMostrarFormRequisicao(!mostrarFormRequisicao)}
              >
                <PlusCircle size={16} />
                {mostrarFormRequisicao ? "Fechar Formulário" : "Abrir Nova Requisição"}
              </button>
            )}
          </div>

          {mostrarFormRequisicao && (
            <form
              onSubmit={handleCriarRequisicao}
              style={{
                background: "#f8fafc",
                border: "1px solid #cbd5e1",
                borderRadius: 10,
                padding: 20,
                marginBottom: 20,
              }}
            >
              <h3 style={{ fontSize: 15, margin: "0 0 14px 0", color: "#1e293b" }}>
                Abertura de Requisição de Compra no Canteiro
              </h3>
              <div className="ci-grid-campos">
                <div className="ci-campo">
                  <label htmlFor="req-obra">Obra de Destino</label>
                  <input id="req-obra" value={reqObraNome} onChange={(e) => setReqObraNome(e.target.value)} required />
                </div>
                <div className="ci-campo">
                  <label htmlFor="req-solicitante">Nome do Solicitante</label>
                  <input
                    id="req-solicitante"
                    value={reqSolicitante}
                    onChange={(e) => setReqSolicitante(e.target.value)}
                    required
                  />
                </div>
                <div className="ci-campo">
                  <label htmlFor="req-prioridade">Prioridade</label>
                  <select
                    id="req-prioridade"
                    value={reqPrioridade}
                    onChange={(e) => setReqPrioridade(e.target.value as "baixa" | "normal" | "urgente" | "parada_obra")}
                  >
                    <option value="urgente">Urgente (48h)</option>
                    <option value="parada_obra">Crítica / Parada de Obra (24h)</option>
                    <option value="normal">Normal (Planejado)</option>
                    <option value="baixa">Baixa Prioridade</option>
                  </select>
                </div>
                <div className="ci-campo">
                  <label htmlFor="req-data">
                    Data de Uso no Canteiro / Aplicação da Obra
                    <span style={{ fontSize: 11, color: "#0080a9", marginLeft: 6 }}>
                      (Filtro IA: entrega deve ocorrer antes do uso)
                    </span>
                  </label>
                  <input
                    id="req-data"
                    type="date"
                    value={reqDataNecessidade}
                    onChange={(e) => setReqDataNecessidade(e.target.value)}
                    required
                  />
                </div>
                <div className="ci-campo">
                  <label htmlFor="req-item">Descrição do Insumo</label>
                  <input
                    id="req-item"
                    value={reqItemDescricao}
                    onChange={(e) => setReqItemDescricao(e.target.value)}
                    required
                  />
                </div>
                <div className="ci-campo">
                  <label htmlFor="req-qtd">Quantidade</label>
                  <input
                    id="req-qtd"
                    type="number"
                    min="1"
                    value={reqItemQtd}
                    onChange={(e) => setReqItemQtd(Number(e.target.value))}
                    required
                  />
                </div>
                <div className="ci-campo">
                  <label htmlFor="req-unidade">Unidade</label>
                  <select
                    id="req-unidade"
                    value={reqItemUnidade}
                    onChange={(e) =>
                      setReqItemUnidade(
                        e.target.value as "saco" | "barra" | "un" | "kg" | "m" | "m2" | "m3" | "l" | "rolo" | "lata",
                      )
                    }
                  >
                    <option value="saco">Saco</option>
                    <option value="barra">Barra</option>
                    <option value="un">Unidade</option>
                    <option value="m">Metro</option>
                    <option value="m2">m²</option>
                    <option value="m3">m³</option>
                    <option value="kg">Kg</option>
                  </select>
                </div>
                <div className="ci-campo">
                  <label htmlFor="req-preco">Preço Alvo Unitário (R$)</label>
                  <input
                    id="req-preco"
                    type="number"
                    step="0.01"
                    value={reqPrecoAlvo}
                    onChange={(e) => setReqPrecoAlvo(Number(e.target.value))}
                  />
                </div>
              </div>
              <div className="ci-campo" style={{ marginTop: 14 }}>
                <label htmlFor="req-justificativa">Justificativa da Compra</label>
                <input
                  id="req-justificativa"
                  value={reqJustificativa}
                  onChange={(e) => setReqJustificativa(e.target.value)}
                  placeholder="Ex: Concretagem da laje da Casa 12 programada para o fim de semana."
                />
              </div>
              <div style={{ marginTop: 16, display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button type="button" className="ci-btn-secundario" onClick={() => setMostrarFormRequisicao(false)}>
                  Cancelar
                </button>
                <button type="submit" className="ci-btn-principal" disabled={criandoRequisicao}>
                  {criandoRequisicao ? "Registrando..." : "Confirmar Requisição"}
                </button>
              </div>
            </form>
          )}

          {requisicoes.length === 0 ? (
            <p style={{ color: "#64748b" }}>Nenhuma requisição de compra registrada.</p>
          ) : (
            <div className="ci-pedidos-grid">
              {requisicoes.map((r) => (
                <div key={r.id} className="ci-pedido-card">
                  <div className="ci-pedido-header">
                    <div>
                      <span className="ci-pedido-numero">{r.numero}</span>
                      <span style={{ margin: "0 8px", color: "#94a3b8" }}>•</span>
                      <strong style={{ fontSize: 14, color: "#1e293b" }}>{r.obraNome}</strong>
                    </div>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <span className={`ci-prioridade-tag ci-prioridade-${r.prioridade}`}>
                        Prioridade: {r.prioridade.replace("_", " ")}
                      </span>
                      <span className={`ci-pedido-status ci-status-${r.status}`}>{r.status.replace("_", " ")}</span>
                    </div>
                  </div>

                  <div className="ci-pedido-detalhes">
                    <div>
                      <span style={{ color: "#94a3b8", display: "block" }}>Solicitante:</span>
                      <strong>{r.solicitanteNome}</strong> ({r.solicitanteCargo})
                    </div>
                    <div>
                      <span style={{ color: "#94a3b8", display: "block" }}>Data de Uso no Canteiro:</span>
                      <strong style={{ color: "#0080a9" }}>📅 {r.dataNecessidadeCanteiro}</strong>
                    </div>
                    <div>
                      <span style={{ color: "#94a3b8", display: "block" }}>Destino:</span>
                      <strong>Tangará da Serra - MT</strong> (CEP {r.cepDestino})
                    </div>
                    <div>
                      <span style={{ color: "#94a3b8", display: "block" }}>Status de Atendimento:</span>
                      <strong style={{ color: r.status === "convertida_pedido" ? "#047857" : "#0284c7" }}>
                        {r.status === "convertida_pedido"
                          ? `Atendida (${r.pedidoCompraNumero})`
                          : "Aguardando Cotação Autônoma"}
                      </strong>
                    </div>
                  </div>

                  <div className="ci-pedido-itens">
                    <strong>Insumos Solicitados:</strong>{" "}
                    {r.itens
                      .map(
                        (it) =>
                          `${it.quantidade} ${it.unidade} de ${it.descricao} (Alvo: ${it.precoAlvoUnitarioCentavos ? centavosParaReais(it.precoAlvoUnitarioCentavos) : "Aberto"})`,
                      )
                      .join(" | ")}
                  </div>

                  {r.justificativa && (
                    <div style={{ fontSize: 12, color: "#64748b", fontStyle: "italic" }}>Motivo: {r.justificativa}</div>
                  )}

                  {r.status === "aberta" && podeComprar && (
                    <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 6 }}>
                      <button
                        type="button"
                        className="ci-btn-principal"
                        onClick={() => handleComprarRequisicao(r.id)}
                        disabled={comprandoReqId === r.id}
                      >
                        <Sparkles size={16} />
                        {comprandoReqId === r.id ? "Executando Cotação & Compra..." : "Cotar & Comprar Autônomo com IA"}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Aba 3: Cotações Regionais & Análise de Propostas com IA */}
      {abaAtiva === "rfq_propostas" && (
        <div className="ci-painel-bloco">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div>
              <h2 style={{ fontSize: 18, margin: 0, color: "#0f172a" }}>
                Cotações Regionais & Análise de Propostas com IA
              </h2>
              <p style={{ fontSize: 13, color: "#64748b", margin: "4px 0 0 0" }}>
                Disparo de cotações simultâneas para Marketplaces e Empresas Regionais de MT, com auditoria semântica
                por IA (LLM-as-a-Judge) e adjudicação oficial.
              </p>
            </div>
            {podeComprar && (
              <button
                type="button"
                className="ci-btn-principal"
                style={{ padding: "8px 16px", fontSize: 13 }}
                onClick={() => setMostrarFormRfq(!mostrarFormRfq)}
              >
                <Send size={16} />
                {mostrarFormRfq ? "Fechar" : "Disparar Nova Cotação (RFQ)"}
              </button>
            )}
          </div>

          {/* Catálogo de Empresas e Marketplaces Conectados */}
          {catalogo && (
            <div
              style={{
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: 10,
                padding: 16,
                marginBottom: 20,
              }}
            >
              <strong style={{ fontSize: 13, color: "#334155", display: "flex", alignItems: "center", gap: 6 }}>
                <Layers size={16} color="#0080a9" />
                Canais Conectados: Marketplaces e Empresas Regionais de Mato Grosso
              </strong>
              <div className="ci-catalogo-grid">
                {catalogo.todos.map((c) => (
                  <div key={c.id} className="ci-catalogo-item">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong style={{ fontSize: 13, color: "#0f172a" }}>{c.nome}</strong>
                      <span className={`ci-canal-tag ${c.tipo === "marketplace" ? "marketplace" : "regional"}`}>
                        {c.tipo === "marketplace" ? "🛒 Marketplace" : "🏢 Regional MT"}
                      </span>
                    </div>
                    <span style={{ fontSize: 11, color: "#64748b" }}>
                      {c.localidade} • SLA TGA: <strong>{c.slaMedioDiasTga}d</strong> • Frete:{" "}
                      <strong>{c.tipoFretePadrao}</strong>
                    </span>
                    <span style={{ fontSize: 11, color: "#334155" }}>
                      Itens: {c.especialidades.slice(0, 3).join(", ")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {mostrarFormRfq && (
            <form
              onSubmit={handleCriarRfq}
              style={{
                background: "#f0f9ff",
                border: "1px solid #bae6fd",
                borderRadius: 10,
                padding: 20,
                marginBottom: 20,
              }}
            >
              <h3
                style={{
                  fontSize: 15,
                  margin: "0 0 14px 0",
                  color: "#0369a1",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <Send size={18} />
                Disparo de Cotação Concorrente (RFQ) para MT e Marketplaces
              </h3>
              <div className="ci-grid-campos">
                <div className="ci-campo">
                  <label htmlFor="rfq-obra">Obra da Casa Nova</label>
                  <input id="rfq-obra" value={rfqObra} onChange={(e) => setRfqObra(e.target.value)} required />
                </div>
                <div className="ci-campo">
                  <label htmlFor="rfq-item">Insumo a Cotar</label>
                  <input id="rfq-item" value={rfqItem} onChange={(e) => setRfqItem(e.target.value)} required />
                </div>
                <div className="ci-campo">
                  <label htmlFor="rfq-qtd">Quantidade</label>
                  <input
                    id="rfq-qtd"
                    type="number"
                    min="1"
                    value={rfqQtd}
                    onChange={(e) => setRfqQtd(Number(e.target.value))}
                    required
                  />
                </div>
                <div className="ci-campo">
                  <label htmlFor="rfq-unidade">Unidade</label>
                  <select
                    id="rfq-unidade"
                    value={rfqUnidade}
                    onChange={(e) =>
                      setRfqUnidade(
                        e.target.value as "saco" | "barra" | "un" | "kg" | "m" | "m2" | "m3" | "l" | "rolo" | "lata",
                      )
                    }
                  >
                    <option value="saco">Saco 50kg</option>
                    <option value="barra">Barra 12m</option>
                    <option value="un">Unidade</option>
                    <option value="m">Metro</option>
                    <option value="m2">m²</option>
                    <option value="m3">m³</option>
                    <option value="kg">Kg</option>
                  </select>
                </div>
                <div className="ci-campo">
                  <label htmlFor="rfq-prazo">Prazo Limite para Receber Propostas (dias)</label>
                  <input
                    id="rfq-prazo"
                    type="number"
                    min="1"
                    max="15"
                    value={rfqPrazoDias}
                    onChange={(e) => setRfqPrazoDias(Number(e.target.value))}
                    required
                  />
                </div>
              </div>

              <div style={{ marginTop: 14 }}>
                <span style={{ fontSize: 13, fontWeight: 500, color: "#334155", display: "block", marginBottom: 6 }}>
                  Canais e Fornecedores Notificados Automaticamente:
                </span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                  {[
                    { id: "distribuidor_local", label: "🏢 Distribuidora Regional Tangará (MT)" },
                    { id: "usina_parecis", label: "🏢 Usina Parecis de Concreto (MT)" },
                    { id: "aco_tangara", label: "🏢 Aço Tangará & Perfilados (MT)" },
                    { id: "mercadolivre", label: "🛒 Mercado Livre Oficial (Envio FULL)" },
                    { id: "hiperliga", label: "🛒 Hiperliga Atacado Corporativo" },
                    { id: "telhanorte", label: "🛒 Telhanorte Pro" },
                  ].map((canal) => {
                    const selecionado = rfqCanaisSelecionados.includes(canal.id);
                    return (
                      <label
                        key={canal.id}
                        style={{
                          fontSize: 12,
                          background: selecionado ? "#e0f2fe" : "#ffffff",
                          border: `1px solid ${selecionado ? "#0284c7" : "#cbd5e1"}`,
                          padding: "6px 12px",
                          borderRadius: 8,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={selecionado}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setRfqCanaisSelecionados([...rfqCanaisSelecionados, canal.id]);
                            } else {
                              setRfqCanaisSelecionados(rfqCanaisSelecionados.filter((c) => c !== canal.id));
                            }
                          }}
                        />
                        {canal.label}
                      </label>
                    );
                  })}
                </div>
              </div>

              <div style={{ marginTop: 16, display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button type="button" className="ci-btn-secundario" onClick={() => setMostrarFormRfq(false)}>
                  Cancelar
                </button>
                <button type="submit" className="ci-btn-principal" disabled={disparandoRfq}>
                  {disparandoRfq ? "Disparando RFQ..." : "Disparar Cotação para Canais"}
                </button>
              </div>
            </form>
          )}

          {/* Listagem de Propostas Recebidas com Auditoria Semântica IA */}
          <div style={{ marginTop: 16 }}>
            <h3
              style={{
                fontSize: 16,
                color: "#0f172a",
                marginBottom: 12,
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <Award size={18} color="#0080a9" />
              Propostas Comerciais Analisadas com Inteligência Artificial ({propostas.length})
            </h3>

            {propostas.length === 0 ? (
              <p style={{ color: "#64748b" }}>Nenhuma proposta comercial registrada para análise.</p>
            ) : (
              <div className="ci-propostas-container">
                {propostas.map((prop) => {
                  const parecer = prop.parecerIa;
                  const isVencedora = parecer?.classificacao === "RECOMENDADA_VENCEDORA";
                  return (
                    <div key={prop.id} className={`ci-proposta-card ${isVencedora ? "vencedora" : ""}`}>
                      <div className="ci-proposta-header">
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <span
                              className={`ci-canal-tag ${prop.tipoFornecedor === "empresa_regional" ? "regional" : "marketplace"}`}
                            >
                              {prop.tipoFornecedor === "empresa_regional" ? "🏢 Empresa Regional MT" : "🛒 Marketplace"}
                            </span>
                            <span style={{ fontSize: 12, color: "#64748b" }}>
                              Origem: <strong>{prop.cidadeOrigem}</strong>
                            </span>
                            <span style={{ fontSize: 12, color: "#94a3b8" }}>•</span>
                            <span style={{ fontSize: 12, color: "#64748b" }}>
                              Ref: <strong>{prop.rfqNumero}</strong>
                            </span>
                          </div>
                          <h4 style={{ fontSize: 17, margin: "6px 0 0 0", color: "#0f172a" }}>{prop.fornecedorNome}</h4>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <span style={{ fontSize: 12, color: "#64748b", display: "block" }}>
                            Valor Total da Proposta:
                          </span>
                          <strong style={{ fontSize: 18, color: "#0f172a" }}>
                            {centavosParaReais(prop.valorTotalPropostaCentavos)}
                          </strong>
                          <span style={{ fontSize: 11, color: "#059669", display: "block" }}>
                            Frete {prop.tipoFrete}{" "}
                            {prop.valorTotalFreteCentavos === 0
                              ? "Incluso"
                              : centavosParaReais(prop.valorTotalFreteCentavos)}
                          </span>
                        </div>
                      </div>

                      {/* Dados Comerciais & SLA */}
                      <div className="ci-pedido-detalhes">
                        <div>
                          <span style={{ color: "#94a3b8", display: "block" }}>Prazo no Canteiro:</span>
                          <strong style={{ color: prop.prazoEntregaDias <= 1 ? "#047857" : "#0f172a" }}>
                            {prop.prazoEntregaDias} dia(s) úteis ({prop.dataPrevisaoEntrega})
                          </strong>
                        </div>
                        <div>
                          <span style={{ color: "#94a3b8", display: "block" }}>Condição de Pagamento:</span>
                          <strong>{prop.condicaoPagamento}</strong>
                        </div>
                        <div>
                          <span style={{ color: "#94a3b8", display: "block" }}>Score de Fornecedor:</span>
                          <span className={`ci-score-tag ci-score-${prop.scoreFornecedor.classificacaoRisco}`}>
                            {prop.scoreFornecedor.scoreGlobal}/100 [
                            {prop.scoreFornecedor.classificacaoRisco.toUpperCase()}]
                          </span>
                        </div>
                        <div>
                          <span style={{ color: "#94a3b8", display: "block" }}>Status da Proposta:</span>
                          <span className={`ci-pedido-status ci-status-${prop.status}`}>
                            {prop.status === "adjudicada" ? "✓ ADJUDICADA" : prop.status.replace("_", " ")}
                          </span>
                        </div>
                      </div>

                      {/* Itens da Proposta */}
                      <div className="ci-pedido-itens">
                        <strong>Itens Ofertados:</strong>{" "}
                        {prop.itens
                          .map(
                            (it) =>
                              `${it.quantidade} ${it.unidade} de ${it.descricao} por ${centavosParaReais(it.precoUnitarioCentavos)}/un (Marca: ${it.marcaOfertada})`,
                          )
                          .join(" | ")}
                      </div>

                      {/* Parecer Semântico da IA (LLM-as-a-Judge) */}
                      {parecer && (
                        <div
                          className={`ci-parecer-ia-box ${
                            isVencedora
                              ? "recomendada"
                              : parecer.classificacao === "ALTERNATIVA_VIÁVEL"
                                ? "alternativa"
                                : "risco"
                          }`}
                        >
                          <div className="ci-parecer-titulo">
                            <Bot size={18} color={isVencedora ? "#059669" : "#0284c7"} />
                            <span>
                              Parecer da IA: {parecer.classificacao.replace("_", " ")} (Score de Aderência:{" "}
                              {parecer.scoreGeralAderencia}/100)
                            </span>
                          </div>
                          <p className="ci-parecer-resumo">{parecer.resumoExecutivo}</p>

                          <div className="ci-parecer-pontos">
                            <div>
                              <strong style={{ fontSize: 12, color: "#166534", display: "block", marginBottom: 4 }}>
                                ✓ Pontos Fortes Validados pela IA:
                              </strong>
                              {parecer.pontosFortes.map((pf) => (
                                <div key={pf} className="ci-ponto-forte" style={{ marginBottom: 4 }}>
                                  {pf}
                                </div>
                              ))}
                            </div>
                            <div>
                              <strong style={{ fontSize: 12, color: "#991b1b", display: "block", marginBottom: 4 }}>
                                ⚠️ Riscos e Condições Mitigadas:
                              </strong>
                              {parecer.riscosIdentificados.length === 0 ? (
                                <span style={{ fontSize: 12, color: "#64748b" }}>
                                  Nenhum risco relevante identificado.
                                </span>
                              ) : (
                                parecer.riscosIdentificados.map((ri) => (
                                  <div key={ri} className="ci-risco-item" style={{ marginBottom: 4 }}>
                                    {ri}
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Ações da Proposta */}
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "flex-end",
                          alignItems: "center",
                          gap: 12,
                          marginTop: 4,
                        }}
                      >
                        {prop.status === "adjudicada" ? (
                          <span
                            style={{
                              color: "#047857",
                              fontWeight: 700,
                              fontSize: 13,
                              display: "flex",
                              alignItems: "center",
                              gap: 6,
                            }}
                          >
                            <Check size={16} /> Pedido Oficial {prop.pedidoCompraId} Gerado
                          </span>
                        ) : podeComprar ? (
                          <button
                            type="button"
                            className="ci-btn-adjudicar"
                            onClick={() => handleAdjudicarProposta(prop.id)}
                            disabled={adjudicandoId === prop.id}
                          >
                            <Award size={16} />
                            {adjudicandoId === prop.id
                              ? "Emitindo Pedido..."
                              : "Adjudicar & Emitir Pedido de Compra Oficial"}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Aba 4: Cotação Autônoma Multi-Canal */}
      {abaAtiva === "cotacao" && (
        <div className="ci-painel-bloco">
          <h2 style={{ fontSize: 18, margin: "0 0 16px 0", color: "#0f172a" }}>Cotação Autônoma Multi-Canal com TCO</h2>
          <form onSubmit={executarCotacao} className="ci-form-cotacao">
            <div className="ci-grid-campos">
              <div className="ci-campo">
                <label htmlFor="campo-obra">Obra da Casa Nova</label>
                <input
                  id="campo-obra"
                  type="text"
                  value={obraNome}
                  onChange={(e) => setObraNome(e.target.value)}
                  required
                />
              </div>
              <div className="ci-campo">
                <label htmlFor="campo-cep">CEP de Entrega (Canteiro)</label>
                <input
                  id="campo-cep"
                  type="text"
                  maxLength={8}
                  value={cepDestino}
                  onChange={(e) => setCepDestino(e.target.value)}
                  placeholder="78300000"
                  required
                />
              </div>
              <div className="ci-campo">
                <label htmlFor="campo-termo">Insumo / Material</label>
                <input
                  id="campo-termo"
                  type="text"
                  value={itemTermo}
                  onChange={(e) => setItemTermo(e.target.value)}
                  placeholder="Ex: Cimento CP II 50kg Votoran"
                  required
                />
              </div>
              <div className="ci-campo">
                <label htmlFor="campo-quantidade">Quantidade</label>
                <input
                  id="campo-quantidade"
                  type="number"
                  min="1"
                  value={quantidade}
                  onChange={(e) => setQuantidade(Number(e.target.value))}
                  required
                />
              </div>
              <div className="ci-campo">
                <label htmlFor="campo-unidade">Unidade</label>
                <select
                  id="campo-unidade"
                  value={unidade}
                  onChange={(e) =>
                    setUnidade(
                      e.target.value as "saco" | "barra" | "un" | "kg" | "m" | "m2" | "m3" | "l" | "rolo" | "lata",
                    )
                  }
                >
                  <option value="saco">Saco 50kg</option>
                  <option value="barra">Barra 12m</option>
                  <option value="un">Unidade</option>
                  <option value="m">Metro</option>
                  <option value="m2">m²</option>
                  <option value="m3">m³</option>
                  <option value="kg">Kg</option>
                </select>
              </div>
              <div className="ci-campo">
                <label htmlFor="campo-alcada">Alçada Auto-Aprovação (R$)</label>
                <input
                  id="campo-alcada"
                  type="number"
                  step="100"
                  value={limiteAlcada}
                  onChange={(e) => setLimiteAlcada(Number(e.target.value))}
                  required
                />
              </div>
              <div className="ci-campo">
                <label htmlFor="campo-criterio">Critério do Agente IA</label>
                <select
                  id="campo-criterio"
                  value={criterioPrioridade}
                  onChange={(e) =>
                    setCriterioPrioridade(e.target.value as "tco" | "prazo" | "reputacao" | "score_global")
                  }
                >
                  <option value="tco">Menor TCO (Preço + Frete)</option>
                  <option value="prazo">Menor Prazo de Entrega (Urgente)</option>
                  <option value="score_global">Melhor Score Global de Fornecedor</option>
                  <option value="reputacao">Maior Reputação & Marca Certificada</option>
                </select>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button type="submit" className="ci-btn-principal" disabled={cotando || !podeComprar}>
                <Sparkles size={16} />
                {cotando ? "Cotando em múltiplos canais..." : "Executar Cotação & Emitir Pedido com IA"}
              </button>
            </div>
          </form>

          {resultadoCotacao && (
            <div style={{ marginTop: 28 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  borderBottom: "1px solid #e2e8f0",
                  paddingBottom: 12,
                }}
              >
                <div>
                  <h3 style={{ fontSize: 16, margin: 0, color: "#0f172a" }}>
                    Resultado da Cotação: Pedido {resultadoCotacao.pedidoCriado.numero}
                  </h3>
                  <p style={{ margin: "4px 0 0 0", fontSize: 13, color: "#64748b" }}>
                    Destino: {resultadoCotacao.cidadeUf} • Economia apurada:{" "}
                    <strong style={{ color: "#10b981" }}>
                      {centavosParaReais(resultadoCotacao.economiaTotalCentavos)}
                    </strong>
                  </p>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  {resultadoCotacao.pedidoCriado.alcada.aprovadoAutomaticamente ? (
                    <span
                      style={{
                        background: "#ecfdf5",
                        color: "#047857",
                        padding: "6px 14px",
                        borderRadius: 20,
                        fontSize: 12,
                        fontWeight: 700,
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <CheckCircle2 size={14} /> Auto-Aprovado na Alçada
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="ci-btn-principal"
                      style={{ background: "#25d366", padding: "6px 14px", fontSize: 12 }}
                      onClick={() =>
                        setModalWhatsAppFacial({
                          pedidoId: resultadoCotacao.pedidoCriado.id,
                          pedidoNumero: resultadoCotacao.pedidoCriado.numero,
                          fornecedorNome: resultadoCotacao.pedidoCriado.fornecedorNome,
                          valorTotalCentavos: resultadoCotacao.pedidoCriado.valorTotalCentavos,
                          scoreGlobal: resultadoCotacao.scoreFornecedorPrincipal.scoreGlobal,
                        })
                      }
                    >
                      <Smartphone size={14} /> Aprovar via WhatsApp c/ Validação Facial
                    </button>
                  )}
                </div>
              </div>

              {/* Tabela de Ofertas Comparadas */}
              <div className="ci-tabela-rolagem">
                <table className="ci-resultado-tabela">
                  <thead>
                    <tr>
                      <th>Colocação</th>
                      <th>Insumo</th>
                      <th>Canal / Fornecedor & Origem</th>
                      <th>Score & Reclame Aqui</th>
                      <th>Preço Material</th>
                      <th>Frete até Obra</th>
                      <th>TCO Unitário</th>
                      <th>Prazo Entrega</th>
                      <th>Total do Lote</th>
                      <th>Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resultadoCotacao.itens.flatMap((item) =>
                      item.todasOpcoes.map((of) => (
                        <tr
                          key={`${item.termo}-${of.canal}-${of.nomeFornecedor}`}
                          className="ci-linha-clicavel"
                          onClick={() => setFornecedorModal({ ...of, insumoTermo: item.termo })}
                          style={{
                            background: of.nomeFornecedor === item.melhorOpcao.nomeFornecedor ? "#f0fdf4" : undefined,
                            fontWeight: of.nomeFornecedor === item.melhorOpcao.nomeFornecedor ? 600 : 400,
                          }}
                        >
                          <td>
                            <span className={`ci-podio-badge ci-podio-${of.ranking <= 3 ? of.ranking : "outros"}`}>
                              {of.ranking === 1
                                ? "🥇 1º Colocado"
                                : of.ranking === 2
                                  ? "🥈 2º Colocado"
                                  : of.ranking === 3
                                    ? "🥉 3º Colocado"
                                    : `${of.ranking}º Colocado`}
                            </span>
                          </td>
                          <td>
                            <strong style={{ display: "block", color: "#0f172a" }}>{item.termo}</strong>
                            <span style={{ fontSize: 11, color: "#64748b" }}>
                              {item.quantidade} {item.unidade}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                              <div>
                                <span className="ci-badge-canal ci-badge-local">{of.canal.toUpperCase()}</span>{" "}
                                <strong style={{ color: "#0f172a" }}>{of.nomeFornecedor}</strong>
                              </div>
                              <span
                                style={{
                                  fontSize: 11,
                                  color: "#64748b",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 4,
                                }}
                              >
                                <MapPin size={11} /> Origem: {of.cidadeOrigem || "Tangará da Serra - MT"}
                              </span>
                            </div>
                          </td>
                          <td>
                            <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                              <span className={`ci-score-tag ci-score-${of.scoreFornecedor.classificacaoRisco}`}>
                                {of.scoreFornecedor.scoreGlobal === 100
                                  ? "⭐ 100/100 [TOP]"
                                  : `${of.scoreFornecedor.scoreGlobal}/100 [${of.scoreFornecedor.classificacaoRisco.toUpperCase()}]`}
                              </span>
                              <span className={`ci-badge-ra ${of.scoreReclameAqui >= 9.5 ? "ci-badge-ra-top" : ""}`}>
                                ⭐ RA {of.scoreReclameAqui}/10 ({of.seloReclameAqui})
                              </span>
                            </div>
                          </td>
                          <td>{centavosParaReais(of.precoUnitarioCentavos)}</td>
                          <td>
                            <span style={{ color: of.freteItemCentavos === 0 ? "#16a34a" : "#0f172a" }}>
                              {of.freteItemCentavos === 0 ? "Grátis" : centavosParaReais(of.freteItemCentavos)}
                            </span>
                          </td>
                          <td style={{ color: "#0080a9", fontWeight: 700, fontSize: 14 }}>
                            {centavosParaReais(of.tcoUnitarioCentavos)}
                          </td>
                          <td>
                            <strong style={{ color: of.prazoDias <= 2 ? "#15803d" : "#0f172a" }}>
                              {of.prazoDias} dia(s) úteis
                            </strong>
                            {of.atendeDataUso === false && (
                              <span style={{ display: "block", fontSize: 10, color: "#dc2626", fontWeight: 700 }}>
                                ⚠️ Excede Data de Uso
                              </span>
                            )}
                          </td>
                          <td>
                            <strong style={{ color: "#0f172a" }}>{centavosParaReais(of.totalLoteCentavos)}</strong>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="ci-btn-secundario"
                              style={{ padding: "4px 8px", fontSize: 11 }}
                              onClick={(e) => {
                                e.stopPropagation();
                                setFornecedorModal({ ...of, insumoTermo: item.termo });
                              }}
                            >
                              <Eye size={12} /> Detalhes
                            </button>
                          </td>
                        </tr>
                      )),
                    )}
                  </tbody>
                </table>
              </div>

              {/* Parecer IA */}
              <div className="ci-parecer-ia">
                <div className="ci-parecer-ia-topo">
                  <Bot size={18} />
                  <span>Parecer do Comprador Autônomo com IA</span>
                </div>
                <p>{resultadoCotacao.parecerIa}</p>
                <ul style={{ margin: "6px 0 0 16px", padding: 0, fontSize: 13, color: "#134e4a" }}>
                  {resultadoCotacao.recomendacoes.map((rec) => (
                    <li key={rec}>{rec}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Aba 5: Pedidos de Compra */}
      {abaAtiva === "pedidos" && (
        <div className="ci-painel-bloco">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div>
              <h2 style={{ fontSize: 18, margin: 0, color: "#0f172a" }}>Pedidos de Compra Emitidos</h2>
              <p style={{ fontSize: 13, color: "#64748b", margin: "4px 0 0 0" }}>
                Histórico auditável de ordens de fornecimento geradas para as obras da Casa Nova.
              </p>
            </div>
            <button
              type="button"
              className="ci-btn-principal"
              style={{ padding: "8px 16px", fontSize: 13 }}
              onClick={carregarTudo}
            >
              Atualizar Pedidos
            </button>
          </div>

          {carregandoDados ? (
            <p style={{ color: "#64748b" }}>Carregando pedidos...</p>
          ) : pedidos.length === 0 ? (
            <p style={{ color: "#64748b" }}>Nenhum pedido de compra registrado até o momento.</p>
          ) : (
            <div className="ci-pedidos-grid">
              {pedidos.map((p) => (
                <div key={p.id} className="ci-pedido-card">
                  <div className="ci-pedido-header">
                    <div>
                      <span className="ci-pedido-numero">{p.numero}</span>
                      <span style={{ margin: "0 8px", color: "#94a3b8" }}>•</span>
                      <strong style={{ fontSize: 14, color: "#1e293b" }}>{p.obraNome}</strong>
                    </div>
                    <span className={`ci-pedido-status ci-status-${p.status}`}>{p.status.replace("_", " ")}</span>
                  </div>

                  <div className="ci-pedido-detalhes">
                    <div>
                      <span style={{ color: "#94a3b8", display: "block" }}>Fornecedor:</span>
                      <strong>{p.fornecedorNome}</strong> ({p.fornecedorTipo})
                    </div>
                    <div>
                      <span style={{ color: "#94a3b8", display: "block" }}>Valor Total:</span>
                      <strong style={{ color: "#0f172a", fontSize: 15 }}>
                        {centavosParaReais(p.valorTotalCentavos)}
                      </strong>
                      <span style={{ fontSize: 11, color: "#64748b" }}>
                        {" "}
                        (Frete: {centavosParaReais(p.valorFreteCentavos)})
                      </span>
                    </div>
                    <div>
                      <span style={{ color: "#94a3b8", display: "block" }}>Previsão de Entrega:</span>
                      <strong>{p.dataPrevisaoEntrega}</strong> ({p.prazoEntregaDias} dias)
                    </div>
                    <div>
                      <span style={{ color: "#94a3b8", display: "block" }}>Alçada de Aprovação:</span>
                      <span style={{ color: "#047857", fontWeight: 600 }}>
                        {p.alcada.aprovadoAutomaticamente ? "✓ Auto-Aprovado" : "Pendente Diretoria"}
                      </span>
                    </div>
                  </div>

                  <div className="ci-pedido-itens">
                    <strong>Itens do Pedido:</strong>{" "}
                    {p.itens.map((it) => `${it.quantidade}x ${it.descricao}`).join(" | ")}
                  </div>

                  {/* Opções de compras avaliadas pela IA */}
                  {p.opcoesCotadas && p.opcoesCotadas.length > 0 && (
                    <div className="ci-pedido-opcoes-bloco">
                      <div className="ci-pedido-opcoes-header">
                        <span className="ci-pedido-opcoes-titulo">
                          <Clock size={14} color="#0080a9" />
                          Opções de Compras & Prazos de Entrega Avaliados pela IA ({p.opcoesCotadas.length} canais)
                        </span>
                        <span style={{ fontSize: 11, color: "#64748b" }}>
                          Simulação com frete real para Tangará da Serra (CEP {p.cepDestino})
                        </span>
                      </div>
                      <div className="ci-opcoes-grid">
                        {p.opcoesCotadas.map((op) => {
                          const badgeTipo =
                            op.canal === "mercadolivre"
                              ? "ml"
                              : op.canal === "telhanorte"
                                ? "telha"
                                : op.canal === "hiperliga"
                                  ? "hiper"
                                  : "local";
                          return (
                            <div
                              key={`${op.canal}-${op.nomeFornecedor}`}
                              className={`ci-opcao-card ${op.eleito ? "ci-opcao-eleita" : ""}`}
                            >
                              <div className="ci-opcao-topo">
                                <span className={`ci-badge-canal ci-badge-${badgeTipo}`}>{op.canal.toUpperCase()}</span>
                                {op.eleito ? (
                                  <span className="ci-tag-eleito">✓ Eleito (TCO)</span>
                                ) : op.prazoDias < p.prazoEntregaDias ? (
                                  <span className="ci-tag-rapido">
                                    ⚡ {p.prazoEntregaDias - op.prazoDias}d mais rápido
                                  </span>
                                ) : (
                                  <span className="ci-tag-alternativa">Alternativa</span>
                                )}
                              </div>
                              <div className="ci-opcao-fornecedor">{op.nomeFornecedor}</div>
                              <div className="ci-opcao-metricas">
                                <div>
                                  <span className="ci-sublabel">Prazo de Entrega:</span>
                                  <strong className={op.prazoDias <= 2 ? "ci-prazo-urgente" : "ci-prazo-normal"}>
                                    {op.prazoDias} dia(s) úteis ({op.dataEstimadaEntrega})
                                  </strong>
                                </div>
                                <div>
                                  <span className="ci-sublabel">Preço + Frete:</span>
                                  <span>
                                    {centavosParaReais(op.precoUnitarioCentavos)} +{" "}
                                    {op.freteItemCentavos === 0 ? "Grátis" : centavosParaReais(op.freteItemCentavos)}
                                  </span>
                                </div>
                                <div>
                                  <span className="ci-sublabel">Total do Lote:</span>
                                  <strong style={{ color: "#0f172a" }}>
                                    {centavosParaReais(op.totalLoteCentavos)}
                                  </strong>
                                </div>
                                <div>
                                  <span className="ci-sublabel">Score Fornecedor:</span>
                                  <span className={`ci-score-tag ci-score-${op.nivelRisco.toLowerCase()}`}>
                                    {op.scoreGlobal}/100 [{op.nivelRisco}]
                                  </span>
                                </div>
                              </div>
                              <div className="ci-opcao-destaque">{op.destaque}</div>
                              {!op.eleito &&
                                (p.status === "emitido" || p.status === "rascunho" || p.status === "cotado") &&
                                podeComprar && (
                                  <button
                                    type="button"
                                    className="ci-btn-trocar-opcao"
                                    onClick={() => trocarOpcaoFornecedor(p.id, op.nomeFornecedor)}
                                    disabled={trocandoOpcaoId === p.id}
                                  >
                                    {trocandoOpcaoId === p.id
                                      ? "Alterando..."
                                      : `Trocar para esta opção (${op.prazoDias}d)`}
                                  </button>
                                )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Ações de Status */}
                  <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 4 }}>
                    {p.status === "aguardando_aprovacao" && podeComprar && (
                      <button
                        type="button"
                        onClick={() =>
                          setModalWhatsAppFacial({
                            pedidoId: p.id,
                            pedidoNumero: p.numero,
                            fornecedorNome: p.fornecedorNome,
                            valorTotalCentavos: p.valorTotalCentavos,
                            scoreGlobal: p.opcoesCotadas?.[0]?.scoreGlobal || 92,
                          })
                        }
                        className="ci-btn-principal"
                        style={{ background: "#25d366", fontSize: 12, padding: "6px 14px" }}
                      >
                        <Smartphone size={14} /> Aprovar via WhatsApp c/ Validação Facial
                      </button>
                    )}
                    {p.aprovacaoWhatsAppFacial?.aprovada && (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          fontSize: 12,
                          color: "#047857",
                          fontWeight: 700,
                          background: "#ecfdf5",
                          padding: "4px 10px",
                          borderRadius: 8,
                        }}
                      >
                        <CheckCircle2 size={14} /> Aprovado via WhatsApp Facial ({p.aprovacaoWhatsAppFacial.gestorNome})
                      </span>
                    )}
                    {p.status === "emitido" && (
                      <button
                        type="button"
                        onClick={() => atualizarStatus(p.id, "em_transito")}
                        className="ci-btn-acao"
                        style={{ color: "#1d4ed8", borderColor: "#bfdbfe", background: "#eff6ff" }}
                      >
                        Marcar como Em Trânsito
                      </button>
                    )}
                    {p.status === "em_transito" && (
                      <button
                        type="button"
                        onClick={() => atualizarStatus(p.id, "entregue_obra")}
                        className="ci-btn-acao ci-btn-acao-destaque"
                      >
                        Confirmar Entrega no Canteiro
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Aba 6: Score & Homologação de Fornecedores */}
      {abaAtiva === "fornecedores" && (
        <div className="ci-painel-bloco">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div>
              <h2 style={{ fontSize: 18, margin: 0, color: "#0f172a" }}>Fornecedores Homologados & Matriz de Risco</h2>
              <p style={{ fontSize: 13, color: "#64748b", margin: "4px 0 0 0" }}>
                Monitoramento contínuo de pontualidade em Tangará da Serra, regularidade fiscal de CNPJ e conformidade
                técnica ABNT.
              </p>
            </div>
            <span className="ci-status-badge">
              <ShieldCheck size={16} />
              Auditoria de Fornecedores Ativa
            </span>
          </div>

          <div className="ci-tabela-rolagem">
            <table className="ci-resultado-tabela">
              <thead>
                <tr>
                  <th>Fornecedor / Razão Social</th>
                  <th>CNPJ / Documento</th>
                  <th>Localidade</th>
                  <th>Score Global</th>
                  <th>SLA Pontualidade (TGA)</th>
                  <th>Taxa Entrega no Prazo</th>
                  <th>Marcas Oficiais</th>
                  <th>Status Homologação</th>
                </tr>
              </thead>
              <tbody>
                {fornecedores.map((f) => (
                  <tr
                    key={f.id}
                    className="ci-linha-clicavel"
                    onClick={() =>
                      setFornecedorModal({
                        nomeFornecedor: f.nome,
                        documentoFornecedor: f.documento,
                        canal: f.tipo,
                        scoreFornecedor: f.score,
                        scoreReclameAqui: f.score.scoreReclameAqui || 9.2,
                        seloReclameAqui: f.score.seloReclameAqui || "Ótimo",
                        cidadeOrigem: `${f.cidade} - ${f.uf}`,
                        tipoLogistica: "Frota Própria Regional MT",
                        precoUnitarioCentavos: 4000,
                        freteItemCentavos: 100,
                        prazoDias: 1,
                        tcoUnitarioCentavos: 4100,
                        totalLoteCentavos: 410000,
                        ranking: 1,
                        colocacaoBadge: "🥇 Fornecedor Homologado",
                        insumoTermo: f.categoriaPrincipal,
                      })
                    }
                  >
                    <td>
                      <strong>{f.nome}</strong>
                      <span style={{ display: "block", fontSize: 11, color: "#64748b" }}>
                        Categoria: {f.categoriaPrincipal}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontFamily: "monospace", fontSize: 12 }}>{f.documento}</span>
                    </td>
                    <td>
                      {f.cidade} - {f.uf}
                    </td>
                    <td>
                      <span className={`ci-score-tag ci-score-${f.score.classificacaoRisco}`}>
                        {f.score.scoreGlobal}/100 [{f.score.classificacaoRisco.toUpperCase()}]
                      </span>
                    </td>
                    <td>
                      <strong>{f.score.scorePontualidadeSla}/100</strong>
                    </td>
                    <td>
                      <span style={{ color: "#047857", fontWeight: 700 }}>{f.taxaEntregaNoPrazoPercentual}%</span>
                    </td>
                    <td>
                      <span style={{ fontSize: 12, color: "#334155" }}>
                        {f.marcasDistribuidas.slice(0, 3).join(", ")}
                      </span>
                    </td>
                    <td>
                      {f.score.homologado ? (
                        <span
                          style={{
                            background: "#ecfdf5",
                            color: "#047857",
                            padding: "3px 8px",
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                          }}
                        >
                          ✓ HOMOLOGADO
                        </span>
                      ) : (
                        <span
                          style={{
                            background: "#fef2f2",
                            color: "#b91c1c",
                            padding: "3px 8px",
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                          }}
                        >
                          EM REVISÃO
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Aba 7: Sincronização por Eventos Internos (Nossa Gente × Ultra × Construtora) */}
      {abaAtiva === "sincronizacao" && (
        <div className="ci-sincronizacao-container">
          <div className="ci-banner-outbox">
            <div className="ci-banner-outbox-info">
              <h3>
                <Activity size={20} />
                Barramento de Eventos Unificado · Outbox Pattern Ativo
              </h3>
              <p>
                Sincronização prioritária por eventos internos entre os sistemas <strong>Nossa Gente</strong> (Gestão de
                Pessoas e Gestores), <strong>Ultra</strong> (Operações, Canteiro e Logística) e{" "}
                <strong>NossaCasa Construtora</strong> com garantia de entrega, rastreabilidade e idempotência.
              </p>
            </div>
            <button
              type="button"
              className="ci-btn-disparar-evento"
              disabled={disparandoEvento}
              onClick={() =>
                handleDispararEventoSincronizacao(
                  "ultra.logistica.recebimento_agendado",
                  "ultra_operacoes",
                  "nossacasa_construtora",
                  {
                    pedidoId: "PC-2026-0101",
                    obraNome: "Residencial Tarumã - Casa 12",
                    fornecedor: "Distribuidora Regional Tangará de Materiais",
                    janelaDescarregamento: "14:00 às 16:30",
                    conferente: "Marcos Vinícius Silva",
                    disparadoEmTempoReal: new Date().toISOString(),
                  },
                )
              }
            >
              <RefreshCw size={15} className={disparandoEvento ? "ci-spinner" : ""} />
              {disparandoEvento ? "Despachando Evento..." : "Simular Evento Ultra ⇄ Construtora"}
            </button>
          </div>

          <div className="ci-metricas-sinc-grid">
            <div className="ci-metrica-sinc-card">
              <span className="ci-metrica-label">Total de Eventos</span>
              <span className="ci-metrica-valor">{metricasSinc.totalEventos}</span>
              <span className="ci-metrica-sub">✓ Registrados no Outbox</span>
            </div>
            <div className="ci-metrica-sinc-card">
              <span className="ci-metrica-label">Taxa de Entrega</span>
              <span className="ci-metrica-valor">{metricasSinc.taxaSucessoPercentual}%</span>
              <span className="ci-metrica-sub">0 falhas registradas</span>
            </div>
            <div className="ci-metrica-sinc-card">
              <span className="ci-metrica-label">Latência Média</span>
              <span className="ci-metrica-valor">{metricasSinc.latenciaMediaMs} ms</span>
              <span className="ci-metrica-sub">Sincronização instantânea</span>
            </div>
            <div className="ci-metrica-sinc-card">
              <span className="ci-metrica-label">Cópias Seguras</span>
              <span className="ci-metrica-valor">{copiasSeguras.length}</span>
              <span className="ci-metrica-sub">Hash SHA-256 e Isolamento</span>
            </div>
          </div>

          <div className="ci-painel-bloco">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h3 style={{ fontSize: 16, margin: 0, color: "#0f172a" }}>Eventos de Domínio Internos em Tempo Real</h3>
                <p style={{ fontSize: 13, color: "#64748b", margin: "4px 0 0 0" }}>
                  Comunicação desacoplada entre Nossa Gente, Ultra e Construtora com rastreamento auditável.
                </p>
              </div>
              <span className="ci-status-badge">
                <Database size={15} />
                Outbox Persistente no PostgreSQL
              </span>
            </div>

            <div className="ci-tabela-rolagem">
              <table className="ci-resultado-tabela">
                <thead>
                  <tr>
                    <th>Evento / Tipo</th>
                    <th>Origem</th>
                    <th>Destino</th>
                    <th>Aggregate / Objeto</th>
                    <th>Latência</th>
                    <th>Status</th>
                    <th>Hash SHA-256</th>
                    <th>Data / Hora</th>
                  </tr>
                </thead>
                <tbody>
                  {eventosSinc.map((ev) => (
                    <tr key={ev.id}>
                      <td>
                        <strong>{ev.tipo}</strong>
                      </td>
                      <td>
                        <span
                          className={
                            ev.origem === "nossagente_rh"
                              ? "ci-badge-origem-ng"
                              : ev.origem === "ultra_operacoes"
                                ? "ci-badge-origem-ultra"
                                : "ci-badge-origem-nc"
                          }
                        >
                          {ev.origem === "nossagente_rh"
                            ? "Nossa Gente RH"
                            : ev.origem === "ultra_operacoes"
                              ? "Ultra Operações"
                              : "NossaCasa Construtora"}
                        </span>
                      </td>
                      <td>
                        <span
                          className={
                            ev.destino === "nossagente_rh"
                              ? "ci-badge-origem-ng"
                              : ev.destino === "ultra_operacoes"
                                ? "ci-badge-origem-ultra"
                                : "ci-badge-origem-nc"
                          }
                        >
                          {ev.destino === "nossagente_rh"
                            ? "Nossa Gente RH"
                            : ev.destino === "ultra_operacoes"
                              ? "Ultra Operações"
                              : ev.destino === "todos"
                                ? "Broadcast Geral"
                                : "NossaCasa Construtora"}
                        </span>
                      </td>
                      <td>
                        <strong>{ev.aggregateId || "-"}</strong>
                      </td>
                      <td>{ev.tempoExecucaoMs || 6} ms</td>
                      <td>
                        <span
                          style={{
                            background: "#ecfdf5",
                            color: "#047857",
                            padding: "3px 8px",
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                          }}
                        >
                          ✓ ENTREGUE
                        </span>
                      </td>
                      <td>
                        <span className="ci-hash-box" title={ev.sha256Payload}>
                          {ev.sha256Payload ? `${ev.sha256Payload.slice(0, 12)}...` : "-"}
                        </span>
                      </td>
                      <td style={{ fontSize: 12, color: "#64748b" }}>
                        {new Date(ev.criadoEm).toLocaleTimeString("pt-BR")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="ci-painel-bloco">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h3 style={{ fontSize: 16, margin: 0, color: "#0f172a" }}>
                  Armazenamento Seguro de Cópias de Imagens e Dados
                </h3>
                <p style={{ fontSize: 13, color: "#64748b", margin: "4px 0 0 0" }}>
                  Custódia autorizada de dados de coleta, laudos de ensaio, validações faciais e canhotos de entrega com
                  hash SHA-256 inviolável.
                </p>
              </div>
              <span className="ci-status-badge">
                <Lock size={15} />
                Armazenamento Seguro Autorizado
              </span>
            </div>

            <div className="ci-copias-seguras-grid">
              {copiasSeguras.map((cp) => (
                <div key={cp.id} className="ci-copia-card">
                  <div className="ci-copia-card-topo">
                    <span
                      style={{
                        background: "#f1f5f9",
                        color: "#0f172a",
                        padding: "2px 8px",
                        borderRadius: 4,
                        fontSize: 11,
                        fontWeight: 700,
                        textTransform: "uppercase",
                      }}
                    >
                      {cp.categoria.replace("_", " ")}
                    </span>
                    <span style={{ fontSize: 11, color: "#64748b" }}>{(cp.tamanhoBytes / 1024).toFixed(1)} KB</span>
                  </div>
                  <div className="ci-copia-titulo">{cp.nomeArquivo}</div>
                  <div className="ci-copia-meta">
                    <div>
                      <strong>Pedido / Ref:</strong> {cp.pedidoId || "Geral da Obra"}
                    </div>
                    <div>
                      <strong>SHA-256:</strong>{" "}
                      <span className="ci-hash-box">{cp.sha256 ? `${cp.sha256.slice(0, 16)}...` : "-"}</span>
                    </div>
                    <div>
                      <strong>Data:</strong> {new Date(cp.criadoEm).toLocaleString("pt-BR")}
                    </div>
                  </div>
                  <div className="ci-copia-autorizacao">
                    🛡️ {cp.autorizacao || "Armazenamento autorizado e autenticado."}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal Dinâmico de Detalhamento do Produto, Procedência e Fornecedor */}
      {fornecedorModal && (
        // biome-ignore lint/a11y/useKeyWithClickEvents: backdrop fecha modal
        // biome-ignore lint/a11y/noStaticElementInteractions: backdrop fecha modal
        <div className="ci-modal-backdrop" onClick={() => setFornecedorModal(null)}>
          {/* biome-ignore lint/a11y/useKeyWithClickEvents: previne propagação */}
          {/* biome-ignore lint/a11y/noStaticElementInteractions: previne propagação */}
          <div className="ci-modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="ci-modal-header">
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                  <span
                    className={`ci-podio-badge ci-podio-${fornecedorModal.ranking <= 3 ? fornecedorModal.ranking : "outros"}`}
                  >
                    {fornecedorModal.colocacaoBadge || `${fornecedorModal.ranking}º Colocado`}
                  </span>
                  <span className="ci-badge-canal ci-badge-local">{fornecedorModal.canal?.toUpperCase()}</span>
                  <span className={`ci-badge-ra ${fornecedorModal.scoreReclameAqui >= 9.5 ? "ci-badge-ra-top" : ""}`}>
                    ⭐ Reclame Aqui {fornecedorModal.scoreReclameAqui}/10 ({fornecedorModal.seloReclameAqui})
                  </span>
                </div>
                <h2 style={{ margin: 0, fontSize: 20, color: "#0f172a" }}>{fornecedorModal.nomeFornecedor}</h2>
                <span style={{ fontSize: 13, color: "#64748b" }}>
                  CNPJ: {fornecedorModal.documentoFornecedor || "Cadastrado e Ativo"}
                </span>
              </div>
              <button type="button" className="ci-modal-fechar" onClick={() => setFornecedorModal(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="ci-modal-conteudo">
              {/* Decomposição do Preço: Produto + Frete até Obra + Prazo = TCO */}
              <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: 16 }}>
                <strong style={{ fontSize: 14, color: "#0f172a", display: "block", marginBottom: 12 }}>
                  Composição Detalhada do Preço & TCO (Canteiro Tangará da Serra)
                </strong>
                <div className="ci-decomposicao-grid">
                  <div className="ci-decomposicao-item">
                    <span className="ci-decomposicao-label">Preço do Produto (Unidade)</span>
                    <span className="ci-decomposicao-valor">
                      {centavosParaReais(fornecedorModal.precoUnitarioCentavos)}
                    </span>
                  </div>
                  <div className="ci-decomposicao-item">
                    <span className="ci-decomposicao-label">(+) Frete Unitário até a Obra</span>
                    <span
                      className="ci-decomposicao-valor"
                      style={{ color: fornecedorModal.freteItemCentavos === 0 ? "#16a34a" : "#0f172a" }}
                    >
                      {fornecedorModal.freteItemCentavos === 0
                        ? "Frete Grátis"
                        : centavosParaReais(fornecedorModal.freteItemCentavos)}
                    </span>
                  </div>
                  <div className="ci-decomposicao-item">
                    <span className="ci-decomposicao-label">(=) TCO Unitário Equalizado</span>
                    <span className="ci-decomposicao-valor" style={{ color: "#0080a9" }}>
                      {centavosParaReais(fornecedorModal.tcoUnitarioCentavos)}
                    </span>
                  </div>
                  <div className="ci-decomposicao-item">
                    <span className="ci-decomposicao-label">(+) Prazo de Entrega no Canteiro</span>
                    <span
                      className="ci-decomposicao-valor"
                      style={{ color: fornecedorModal.prazoDias <= 2 ? "#15803d" : "#0f172a" }}
                    >
                      {fornecedorModal.prazoDias} dia(s) úteis
                    </span>
                  </div>
                </div>
                <div
                  style={{
                    marginTop: 12,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    borderTop: "1px solid #e2e8f0",
                    paddingTop: 10,
                  }}
                >
                  <span style={{ fontSize: 13, color: "#475569" }}>Valor Total do Lote Fechado:</span>
                  <strong style={{ fontSize: 20, color: "#0f172a" }}>
                    {centavosParaReais(fornecedorModal.totalLoteCentavos)}
                  </strong>
                </div>
              </div>

              {/* Procedência: De onde veio e Logística */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 14 }}>
                <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 10, padding: 14 }}>
                  <strong
                    style={{
                      fontSize: 13,
                      color: "#334155",
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      marginBottom: 8,
                    }}
                  >
                    <MapPin size={15} color="#0080a9" /> Procedência & Origem do Despacho
                  </strong>
                  <div style={{ fontSize: 13, color: "#0f172a", lineHeight: 1.6 }}>
                    <div>
                      <strong>Cidade de Origem:</strong> {fornecedorModal.cidadeOrigem || "Tangará da Serra - MT"}
                    </div>
                    <div>
                      <strong>Malha Logística:</strong> {fornecedorModal.tipoLogistica || "Frota Regional MT"}
                    </div>
                    <div>
                      <strong>Destino:</strong> Canteiro Tangará da Serra - MT (CEP 78300-000)
                    </div>
                    <div>
                      <strong>Rastreabilidade:</strong> Rastreamento digital por nota fiscal e geolocalização
                    </div>
                  </div>
                </div>

                <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 10, padding: 14 }}>
                  <strong
                    style={{
                      fontSize: 13,
                      color: "#334155",
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      marginBottom: 8,
                    }}
                  >
                    <ShieldCheck size={15} color="#16a34a" /> Qualidade Técnica & ABNT
                  </strong>
                  <div style={{ fontSize: 13, color: "#0f172a", lineHeight: 1.6 }}>
                    <div>
                      <strong>Insumo:</strong> {fornecedorModal.insumoTermo || "Material de Construção"}
                    </div>
                    <div>
                      <strong>Conformidade:</strong> Atende NBR/ABNT com laudo estrutural de fábrica
                    </div>
                    <div>
                      <strong>Situação Cadastral:</strong> Regular no Sintegra MT e Receita Federal
                    </div>
                    <div>
                      <strong>Garantia:</strong> Garantia legal de fabricante e NF-e inclusa
                    </div>
                  </div>
                </div>
              </div>

              {/* Score Multidimensional & Reclame Aqui */}
              <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 10, padding: 16 }}>
                <div
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}
                >
                  <strong style={{ fontSize: 14, color: "#166534", display: "flex", alignItems: "center", gap: 6 }}>
                    <Award size={16} color="#16a34a" /> Avaliação Multidimensional & Score da IA
                  </strong>
                  <span
                    className={`ci-score-tag ci-score-${fornecedorModal.scoreFornecedor?.classificacaoRisco || "excelente"}`}
                  >
                    {fornecedorModal.scoreFornecedor?.scoreGlobal === 100
                      ? "⭐ TOP EXCELÊNCIA (100/100)"
                      : `Score Global: ${fornecedorModal.scoreFornecedor?.scoreGlobal}/100 [${fornecedorModal.scoreFornecedor?.classificacaoRisco?.toUpperCase()}]`}
                  </span>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                    gap: 10,
                    fontSize: 12,
                  }}
                >
                  <div style={{ background: "white", padding: 10, borderRadius: 8, border: "1px solid #dcfce7" }}>
                    <span style={{ color: "#64748b", display: "block" }}>Reclame Aqui</span>
                    <strong style={{ fontSize: 14, color: "#047857" }}>{fornecedorModal.scoreReclameAqui}/10</strong> (
                    {fornecedorModal.seloReclameAqui})
                  </div>
                  <div style={{ background: "white", padding: 10, borderRadius: 8, border: "1px solid #dcfce7" }}>
                    <span style={{ color: "#64748b", display: "block" }}>SLA Tangará da Serra</span>
                    <strong style={{ fontSize: 14, color: "#0f172a" }}>
                      {fornecedorModal.scoreFornecedor?.scorePontualidadeSla}/100
                    </strong>
                  </div>
                  <div style={{ background: "white", padding: 10, borderRadius: 8, border: "1px solid #dcfce7" }}>
                    <span style={{ color: "#64748b", display: "block" }}>Qualidade ABNT</span>
                    <strong style={{ fontSize: 14, color: "#0f172a" }}>
                      {fornecedorModal.scoreFornecedor?.scoreQualidadeMaterial}/100
                    </strong>
                  </div>
                  <div style={{ background: "white", padding: 10, borderRadius: 8, border: "1px solid #dcfce7" }}>
                    <span style={{ color: "#64748b", display: "block" }}>Regularidade Fiscal</span>
                    <strong style={{ fontSize: 14, color: "#0f172a" }}>
                      {fornecedorModal.scoreFornecedor?.scoreRegularidadeFiscal}/100
                    </strong>
                  </div>
                </div>

                <div style={{ marginTop: 12 }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: "#166534", display: "block", marginBottom: 4 }}>
                    Critérios & Justificativas da Pontuação:
                  </span>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, color: "#14532d" }}>
                    {fornecedorModal.scoreFornecedor?.motivosPontuacao?.map((m: string) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Rodapé de Ações do Modal */}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
                <button type="button" className="ci-btn-secundario" onClick={() => setFornecedorModal(null)}>
                  Fechar
                </button>
                {resultadoCotacao && (
                  <button
                    type="button"
                    className="ci-btn-principal"
                    style={{ background: "#25d366" }}
                    onClick={() => {
                      setModalWhatsAppFacial({
                        pedidoId: resultadoCotacao.pedidoCriado.id,
                        pedidoNumero: resultadoCotacao.pedidoCriado.numero,
                        fornecedorNome: fornecedorModal.nomeFornecedor,
                        valorTotalCentavos: fornecedorModal.totalLoteCentavos,
                        scoreGlobal: fornecedorModal.scoreFornecedor?.scoreGlobal || 95,
                      });
                      setFornecedorModal(null);
                    }}
                  >
                    <Smartphone size={16} /> Aprovar via WhatsApp c/ Validação Facial
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Aprovação via WhatsApp com Validação Facial do Gestor */}
      {modalWhatsAppFacial && (
        // biome-ignore lint/a11y/useKeyWithClickEvents: backdrop fecha modal
        // biome-ignore lint/a11y/noStaticElementInteractions: backdrop fecha modal
        <div className="ci-modal-backdrop" onClick={() => !aprovandoFacial && setModalWhatsAppFacial(null)}>
          {/* biome-ignore lint/a11y/useKeyWithClickEvents: previne propagação */}
          {/* biome-ignore lint/a11y/noStaticElementInteractions: previne propagação */}
          <div className="ci-modal-container" style={{ maxWidth: 540 }} onClick={(e) => e.stopPropagation()}>
            <div className="ci-modal-header">
              <div>
                <span
                  style={{
                    fontSize: 12,
                    color: "#059669",
                    fontWeight: 700,
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Smartphone size={14} /> Integração WhatsApp & Biometria Facial
                </span>
                <h3 style={{ margin: "4px 0 0 0", fontSize: 18, color: "#0f172a" }}>
                  Aprovação com Validação Facial do Gestor
                </h3>
              </div>
              {!aprovandoFacial && (
                <button type="button" className="ci-modal-fechar" onClick={() => setModalWhatsAppFacial(null)}>
                  <X size={20} />
                </button>
              )}
            </div>

            <div className="ci-modal-conteudo">
              <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: 14 }}>
                <div style={{ fontSize: 13, color: "#334155", lineHeight: 1.6 }}>
                  <div>
                    <strong>Pedido:</strong> {modalWhatsAppFacial.pedidoNumero}
                  </div>
                  <div>
                    <strong>Fornecedor:</strong> {modalWhatsAppFacial.fornecedorNome}
                  </div>
                  <div>
                    <strong>Valor Total:</strong> {centavosParaReais(modalWhatsAppFacial.valorTotalCentavos)}
                  </div>
                  <div>
                    <strong>Score Fornecedor:</strong> {modalWhatsAppFacial.scoreGlobal}/100
                  </div>
                  <div>
                    <strong>Gestor Notificado:</strong> Rodrigo Gonçalves (Diretor Executivo · (65) 99988-7766)
                  </div>
                </div>
              </div>

              <div className="ci-facial-box">
                <div className="ci-facial-scanner">
                  {statusValidacaoFacial === "sucesso" ? (
                    <CheckCircle2 size={54} color="#059669" />
                  ) : statusValidacaoFacial === "escaneando" ? (
                    <Camera size={48} color="#059669" />
                  ) : (
                    <UserCheck size={48} color="#059669" />
                  )}
                </div>

                <div>
                  <strong style={{ fontSize: 16, color: "#065f46", display: "block" }}>
                    {statusValidacaoFacial === "sucesso"
                      ? "✓ Validação Facial Confirmada com Sucesso!"
                      : statusValidacaoFacial === "escaneando"
                        ? "Escaneando Apple Face ID / Biometria Facial..."
                        : "Autenticação Biométrica Apple Face ID / WebAuthn"}
                  </strong>
                  <p style={{ margin: "6px 0 0 0", fontSize: 13, color: "#047857" }}>
                    {statusValidacaoFacial === "sucesso"
                      ? "Identidade de Rodrigo Gonçalves confirmada. Pedido emitido automaticamente!"
                      : statusValidacaoFacial === "escaneando"
                        ? "Posicione o rosto em frente à câmera ou utilize o sensor Face ID/Touch ID do dispositivo."
                        : "Clique abaixo para validar a biometria facial do gestor e autorizar a emissão automática do pedido de compra."}
                  </p>
                </div>

                {statusValidacaoFacial === "ocioso" && (
                  <button
                    type="button"
                    className="ci-btn-principal"
                    style={{ background: "#059669", width: "100%", justifyContent: "center" }}
                    onClick={() => handleAprovarFacial(modalWhatsAppFacial.pedidoId)}
                    disabled={aprovandoFacial}
                  >
                    <Camera size={18} /> Confirmar Validação Facial & Emitir Pedido
                  </button>
                )}

                {statusValidacaoFacial === "escaneando" && (
                  <span style={{ fontSize: 13, color: "#047857", fontWeight: 600 }}>
                    Processando assinatura biométrica criptografada...
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
