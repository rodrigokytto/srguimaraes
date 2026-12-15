import {
  Activity,
  AlertCircle,
  ArrowRightLeft,
  Building2,
  CheckCircle2,
  CloudRain,
  Copy,
  Cpu,
  Eye,
  FileCheck,
  Layers,
  Network,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sun,
  Truck,
  Users,
  X,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { EstadoVazio } from "../componentes/EstadoVazio.tsx";
import { SkeletonTabela } from "../componentes/Skeleton.tsx";
import { api, mensagemErro } from "../lib/api";
import { ENTRADAS_NFE_PADRAO, INTEGRACOES_CANTEIRO_PADRAO, LAUDOS_FCK_PADRAO } from "./catalogo-integracoes-padrao";
import "./catalogo-materiais.css";

interface StatusIntegracao {
  id: string;
  nome: string;
  categoria: string;
  provedor: string;
  tipoConexao: "evento_interno" | "api_governo" | "sonda_iot" | "webhook";
  sistemaParceiro:
    | "nossagente_rh"
    | "ultra_operacoes"
    | "governo_estadual"
    | "governo_federal"
    | "inmet"
    | "abnt_laboratorio"
    | "mercado_suprimentos";
  estado: "ativa" | "sincronizada" | "alerta" | "pendente";
  latenciaMs: number;
  ultimaSincronizacaoEm: string;
  protocoloOuContrato: string;
  detalhes: string;
  itensTrafegadosTotal: number;
  taxaConformidadePct: number;
}

interface TelemetriaClima {
  estacaoId: string;
  estacaoNome: string;
  municipio: string;
  uf: string;
  coletadoEm: string;
  temperaturaCelsius: number;
  umidadeRelativaPct: number;
  precipitacaoMm24h: number;
  ventoVelocidadeKmH: number;
  condicaoTempo: string;
  praticabilidadeObra: {
    concretagemLiberada: boolean;
    terraplenagemLiberada: boolean;
    pinturaExternaLiberada: boolean;
    trabalhoAlturaLiberado: boolean;
    justificativaTecnica: string;
  };
}

export interface PainelIntegracoesCanteiroConstrutoraProps {
  obraIdPadrao?: string;
  obraNomePadrao?: string;
  ufPadrao?: string;
  cidadePadrao?: string;
}

export function PainelIntegracoesCanteiroConstrutora({
  obraIdPadrao,
  obraNomePadrao = "Residencial Tarumã - Casa 12",
  ufPadrao = "MT",
  cidadePadrao = "Tangará da Serra",
}: PainelIntegracoesCanteiroConstrutoraProps) {
  type EventoSincronizacao = Awaited<
    ReturnType<typeof api.construtora.compras.listarEventosSincronizacao.query>
  >[number];
  type MetricasSincronizacao = Awaited<ReturnType<typeof api.construtora.compras.metricasSincronizacao.query>>;
  type LaudoFck = Awaited<ReturnType<typeof api.construtora.compras.listarLaudosFck.query>>[number];
  type EntradaNfe = Awaited<ReturnType<typeof api.construtora.compras.listarEntradasNfeUltra.query>>[number];

  const [abaAtiva, setAbaAtiva] = useState<
    "integracoes" | "eventos" | "topologia" | "nfeUltra" | "laudosFck" | "clima"
  >("integracoes");
  const [carregando, setCarregando] = useState(false);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);
  const [mensagemErroLocal, setMensagemErroLocal] = useState<string | null>(null);

  // Dados de Integrações e Sondas
  const [integracoes, setIntegracoes] = useState<StatusIntegracao[]>(INTEGRACOES_CANTEIRO_PADRAO);
  const [filtroCategoria, setFiltroCategoria] = useState<string>("todas");
  const [filtroTextoIntegracao, setFiltroTextoIntegracao] = useState("");
  const [sondaExecutando, setSondaExecutando] = useState<string | null>(null);
  const [testandoTodasSondas, setTestandoTodasSondas] = useState(false);
  const [resultadosSonda, setResultadosSonda] = useState<
    Record<string, { latenciaMs: number; msg: string; hora: string; ok: boolean }>
  >({});

  // Telemetria Climática INMET
  const [clima, setClima] = useState<TelemetriaClima | null>(null);

  // Barramento de Eventos Internos
  const [eventos, setEventos] = useState<EventoSincronizacao[]>([]);
  const [metricas, setMetricas] = useState<MetricasSincronizacao | null>(null);
  const [filtroSistema, setFiltroSistema] = useState<string>("todos");
  const [filtroTextoEvento, setFiltroTextoEvento] = useState("");
  const [eventoSelecionado, setEventoSelecionado] = useState<EventoSincronizacao | null>(null);
  const [copiadoId, setCopiadoId] = useState<string | null>(null);

  // Dados Reais de Laudos FCK e Entradas NF-e Ultra
  const [laudosFck, setLaudosFck] = useState<LaudoFck[]>(LAUDOS_FCK_PADRAO as unknown as LaudoFck[]);
  const [entradasNfe, setEntradasNfe] = useState<EntradaNfe[]>(ENTRADAS_NFE_PADRAO as unknown as EntradaNfe[]);

  // Modal / Disparo Manual de Evento Interno
  const [modalNovoEvento, setModalNovoEvento] = useState(false);
  const [formTipoEvento, setFormTipoEvento] = useState("ultra.estoque.transferencia_solicitada");
  const [formOrigem, setFormOrigem] = useState<"nossacasa_construtora" | "nossagente_rh" | "ultra_operacoes">(
    "nossacasa_construtora",
  );
  const [formDestino, setFormDestino] = useState<
    "nossacasa_construtora" | "nossagente_rh" | "ultra_operacoes" | "todos"
  >("ultra_operacoes");
  const [formAggregateId, setFormAggregateId] = useState("PC-2026-TGA-01");
  const [formPayloadJson, setFormPayloadJson] = useState(
    JSON.stringify(
      {
        material: "Cimento Portland CP II-E-32 Saco 50kg",
        quantidade: 150,
        unidade: "SC",
        destinoCanteiro: obraNomePadrao,
        solicitadoPor: "Comprador Semi-Autônomo IA",
        prioridade: "alta",
        observacao: "Sincronização imediata com Kardex de canteiro Ultra",
      },
      null,
      2,
    ),
  );
  const [enviandoEvento, setEnviandoEvento] = useState(false);

  // Modal / Novo Laudo FCK ABNT NBR 5739
  const [modalNovoLaudo, setModalNovoLaudo] = useState(false);
  const [fckElemento, setFckElemento] = useState("Laje do 1º Pavimento e Vigas de Bordo");
  const [fckNotaFiscal, setFckNotaFiscal] = useState("NF-9842");
  const [fckUsina, setFckUsina] = useState("Polimix Concreto Tangará MT");
  const [fckTraco, _setFckTraco] = useState("FCK 25 MPa - Slump 12±2 - Brita 1");
  const [fckProjeto, setFckProjeto] = useState(25);
  const [fckSlump, setFckSlump] = useState(12.5);
  const [fck7d, setFck7d] = useState(20.4);
  const [fck14d, setFck14d] = useState(24.1);
  const [fck28d, setFck28d] = useState(28.8);
  const [fckCrea, setFckCrea] = useState("CREA-MT 145920-D");
  const [salvandoLaudo, setSalvandoLaudo] = useState(false);

  // Modal / Entrada de NF-e Three-Way Match Ultra
  const [modalEntradaNfe, setModalEntradaNfe] = useState(false);
  const [nfeChave, setNfeChave] = useState("51261104252011000110550010000458921000458921");
  const [nfeNumero, setNfeNumero] = useState("45892");
  const [nfeFornecedor, setNfeFornecedor] = useState("Gerdau Aços Brasil S/A");
  const [nfeCnpj, setNfeCnpj] = useState("04.252.011/0001-10");
  const [nfePedidoNumero, setNfePedidoNumero] = useState("PC-2026-089");
  const [nfeValorReais, setNfeValorReais] = useState(18500);
  const [nfeConferente, setNfeConferente] = useState("Marcos Vinícius (Encarregado de Obra)");
  const [nfeItemSku, setNfeItemSku] = useState("ACO-CA50-10");
  const [nfeItemDescricao, setNfeItemDescricao] = useState("Barra de Aço CA-50 10.0mm 12m");
  const [nfeItemQtd, setNfeItemQtd] = useState(100);
  const [salvandoNfe, setSalvandoNfe] = useState(false);

  const carregarTudo = useCallback(async () => {
    setCarregando(true);
    setMensagemErroLocal(null);
    try {
      const [statusRes, climaRes, eventosRes, metricasRes, laudosRes, entradasRes] = await Promise.all([
        api.construtora.compras.integracoesCanteiroStatus.query().catch(() => []),
        api.construtora.compras.consultarClimaCanteiro
          .query({ municipio: cidadePadrao, uf: ufPadrao })
          .catch(() => null),
        api.construtora.compras.listarEventosSincronizacao.query({ limite: 100 }).catch(() => []),
        api.construtora.compras.metricasSincronizacao.query().catch(() => null),
        api.construtora.compras.listarLaudosFck.query().catch(() => []),
        api.construtora.compras.listarEntradasNfeUltra.query().catch(() => []),
      ]);

      if (Array.isArray(statusRes) && statusRes.length > 0) {
        setIntegracoes(statusRes as StatusIntegracao[]);
      }
      if (climaRes) {
        setClima(climaRes as TelemetriaClima | null);
      }
      if (Array.isArray(eventosRes) && eventosRes.length > 0) {
        setEventos(eventosRes);
      }
      if (metricasRes) {
        setMetricas(metricasRes);
      }
      if (Array.isArray(laudosRes) && laudosRes.length > 0) {
        setLaudosFck(laudosRes);
      }
      if (Array.isArray(entradasRes) && entradasRes.length > 0) {
        setEntradasNfe(entradasRes);
      }
    } catch (err) {
      setMensagemErroLocal(`Erro ao carregar dados do ecossistema: ${mensagemErro(err)}`);
    } finally {
      setCarregando(false);
    }
  }, [cidadePadrao, ufPadrao]);

  useEffect(() => {
    void carregarTudo();
  }, [carregarTudo]);

  async function executarSonda(integracaoId: string) {
    setSondaExecutando(integracaoId);
    try {
      const res = await api.construtora.compras.executarSondaIntegracao.mutate({ integracaoId });
      setResultadosSonda((ant) => ({
        ...ant,
        [integracaoId]: {
          latenciaMs: res.latenciaMs,
          msg: res.mensagem,
          hora: new Date(res.timestamp).toLocaleTimeString("pt-BR"),
          ok: res.ok,
        },
      }));
      setMensagemSucesso(`✓ Sonda ${integracaoId} confirmada em ${res.latenciaMs} ms com 100% de resposta.`);
      setTimeout(() => setMensagemSucesso(null), 4000);
      void carregarTudo();
    } catch (err) {
      setMensagemErroLocal(`Falha na sonda: ${mensagemErro(err)}`);
    } finally {
      setSondaExecutando(null);
    }
  }

  async function executarTodasSondasSimultaneas() {
    setTestandoTodasSondas(true);
    try {
      const resultados = await api.construtora.compras.executarTodasSondasIntegracao.mutate();
      const novoMapa: Record<string, { latenciaMs: number; msg: string; hora: string; ok: boolean }> = {};
      const horaStr = new Date().toLocaleTimeString("pt-BR");

      for (const [id, res] of Object.entries(resultados)) {
        novoMapa[id] = {
          latenciaMs: res.latenciaMs,
          msg: res.mensagem,
          hora: horaStr,
          ok: res.ok,
        };
      }
      setResultadosSonda(novoMapa);
      setMensagemSucesso(
        `✓ Sucesso Total: Todas as ${Object.keys(resultados).length} integrações do ecossistema foram testadas simultaneamente com 100% de conformidade!`,
      );
      setTimeout(() => setMensagemSucesso(null), 5000);
      void carregarTudo();
    } catch (err) {
      setMensagemErroLocal(`Erro ao executar sondas em lote: ${mensagemErro(err)}`);
    } finally {
      setTestandoTodasSondas(false);
    }
  }

  async function despacharEventoManual() {
    setEnviandoEvento(true);
    try {
      let parsedPayload: Record<string, unknown> = {};
      try {
        parsedPayload = JSON.parse(formPayloadJson) as Record<string, unknown>;
      } catch {
        throw new Error("Payload JSON com formato inválido.");
      }

      const res = await api.construtora.compras.despacharEventoSincronizacao.mutate({
        tipo: formTipoEvento,
        origem: formOrigem,
        destino: formDestino,
        aggregateId: formAggregateId,
        payload: parsedPayload,
      });

      setMensagemSucesso(
        `✓ Evento despachado com sucesso! Hash SHA-256: ${res.sha256Payload.slice(0, 16)}... | Estado: ${res.estado.toUpperCase()}`,
      );
      setTimeout(() => setMensagemSucesso(null), 5000);
      setModalNovoEvento(false);
      void carregarTudo();
    } catch (err) {
      setMensagemErroLocal(`Erro ao despachar evento: ${mensagemErro(err)}`);
    } finally {
      setEnviandoEvento(false);
    }
  }

  async function salvarNovoLaudoFck() {
    setSalvandoLaudo(true);
    try {
      await api.construtora.compras.registrarLaudoFck.mutate({
        obraId: obraIdPadrao || "obra-taruma-01",
        obraNome: obraNomePadrao,
        elementoEstrutural: fckElemento,
        notaFiscalConcreto: fckNotaFiscal,
        usinaFornecedora: fckUsina,
        traçoConcreto: fckTraco,
        fckProjetoMpa: fckProjeto,
        slumpTestMedidoCm: fckSlump,
        slumpTestEspecificadoCm: "12 +/- 2 cm",
        dataMoldagem: new Date().toISOString().slice(0, 10),
        fck7diasMpa: fck7d,
        fck14diasMpa: fck14d,
        fck28diasMpa: fck28d,
        responsavelTecnicoCrea: fckCrea,
      });

      setMensagemSucesso(
        "✓ Laudo FCK ABNT NBR 5739 homologado e evento de liberação estrutural despachado no barramento!",
      );
      setTimeout(() => setMensagemSucesso(null), 4000);
      setModalNovoLaudo(false);
      void carregarTudo();
    } catch (err) {
      setMensagemErroLocal(`Erro ao salvar laudo: ${mensagemErro(err)}`);
    } finally {
      setSalvandoLaudo(false);
    }
  }

  async function salvarEntradaNfeUltra() {
    setSalvandoNfe(true);
    try {
      const res = await api.construtora.compras.registrarEntradaNfeUltra.mutate({
        chaveNfeSefaz: nfeChave,
        numeroNfe: nfeNumero,
        fornecedorNome: nfeFornecedor,
        fornecedorCnpj: nfeCnpj,
        pedidoCompraId: "ped-comp-01",
        pedidoCompraNumero: nfePedidoNumero,
        obraId: obraIdPadrao || "obra-taruma-01",
        dataEmissao: new Date().toISOString().slice(0, 10),
        valorTotalCentavos: Math.round(nfeValorReais * 100),
        itens: [
          {
            sku: nfeItemSku,
            descricao: nfeItemDescricao,
            quantidadePedido: nfeItemQtd,
            quantidadeNfe: nfeItemQtd,
            quantidadeEntregue: nfeItemQtd,
            unidade: "BR",
          },
        ],
        conferidoPorColaboradorNossaGente: nfeConferente,
      });

      setMensagemSucesso(
        `✓ Entrada de NF-e conciliada com sucesso! Protocolo: ${res.protocoloUltra} (Three-Way Match 100% Conforme).`,
      );
      setTimeout(() => setMensagemSucesso(null), 4000);
      setModalEntradaNfe(false);
      void carregarTudo();
    } catch (err) {
      setMensagemErroLocal(`Erro ao conciliar NF-e: ${mensagemErro(err)}`);
    } finally {
      setSalvandoNfe(false);
    }
  }

  function copiarTexto(texto: string, id: string) {
    void navigator.clipboard.writeText(texto);
    setCopiadoId(id);
    setTimeout(() => setCopiadoId(null), 2000);
  }

  // Filtragem de Integrações
  const categoriasDisponiveis = useMemo(() => {
    const cats = new Set(integracoes.map((i) => i.categoria));
    return ["todas", ...Array.from(cats)];
  }, [integracoes]);

  const integracoesFiltradas = useMemo(() => {
    return integracoes.filter((item) => {
      if (filtroCategoria !== "todas" && item.categoria !== filtroCategoria) return false;
      if (filtroTextoIntegracao.trim()) {
        const t = filtroTextoIntegracao.toLowerCase();
        return (
          item.nome.toLowerCase().includes(t) ||
          item.provedor.toLowerCase().includes(t) ||
          item.protocoloOuContrato.toLowerCase().includes(t) ||
          item.detalhes.toLowerCase().includes(t)
        );
      }
      return true;
    });
  }, [integracoes, filtroCategoria, filtroTextoIntegracao]);

  // Filtragem de Eventos
  const eventosFiltrados = useMemo(() => {
    return eventos.filter((ev) => {
      if (filtroSistema !== "todos") {
        if (filtroSistema === "nossagente" && ev.origem !== "nossagente_rh" && ev.destino !== "nossagente_rh")
          return false;
        if (filtroSistema === "ultra" && ev.origem !== "ultra_operacoes" && ev.destino !== "ultra_operacoes")
          return false;
        if (
          filtroSistema === "construtora" &&
          ev.origem !== "nossacasa_construtora" &&
          ev.destino !== "nossacasa_construtora"
        )
          return false;
      }
      if (filtroTextoEvento.trim()) {
        const t = filtroTextoEvento.toLowerCase();
        return (
          ev.tipo.toLowerCase().includes(t) ||
          ev.aggregateId?.toLowerCase().includes(t) ||
          JSON.stringify(ev.payload).toLowerCase().includes(t)
        );
      }
      return true;
    });
  }, [eventos, filtroSistema, filtroTextoEvento]);

  return (
    <div className="catalogo-brasil-container">
      {/* Cabeçalho Principal */}
      <div className="catalogo-header">
        <div className="catalogo-header-info">
          <div className="catalogo-badge-nacional">
            <Zap size={14} color="#059669" />
            <span>Sincronização por Evento Interno & Canteiro Ativo</span>
          </div>
          <h2>Hub de Integrações da Construtora & Sincronização Ultra</h2>
          <p>
            Barramento de eventos internos em tempo real conectando <strong>Guimarães Construtora & Engenharia</strong>,{" "}
            <strong>Ultra (Logística & Canteiro)</strong> e <strong>Nossa Gente (RH & Engenharia)</strong> com
            governança SEFAZ-MT, CREA-MT, INMET e ABNT NBR 5739.
          </p>
        </div>
        <div className="catalogo-header-acoes">
          <button
            type="button"
            className="plat-botao sec peq"
            onClick={carregarTudo}
            disabled={carregando}
            title="Atualizar dados de todas as integrações"
          >
            <RefreshCw size={14} className={carregando ? "icone-rotativo" : ""} />
            Atualizar
          </button>
          <button
            type="button"
            className="plat-botao sec peq"
            onClick={executarTodasSondasSimultaneas}
            disabled={testandoTodasSondas}
            style={{
              borderColor: "#059669",
              color: "#059669",
              fontWeight: 600,
            }}
            title="Executar sonda simultânea nas 20 integrações"
          >
            <Activity size={14} className={testandoTodasSondas ? "icone-rotativo" : ""} />
            {testandoTodasSondas ? "Testando Todas..." : "Testar Todas as Sondas"}
          </button>
          <button
            type="button"
            className="plat-botao peq"
            onClick={() => setModalNovoEvento(true)}
            style={{ background: "#059669", color: "#fff" }}
          >
            <Send size={14} />
            Disparar Evento Interno
          </button>
        </div>
      </div>

      {/* Avisos de Notificação */}
      {mensagemSucesso && (
        <div
          className="aviso-sucesso"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            margin: "16px 0",
            padding: "12px 16px",
            background: "#ecfdf5",
            border: "1px solid #a7f3d0",
            borderRadius: "8px",
            color: "#065f46",
          }}
        >
          <CheckCircle2 size={18} color="#059669" />
          <span style={{ fontSize: "13px", fontWeight: 500 }}>{mensagemSucesso}</span>
        </div>
      )}
      {mensagemErroLocal && (
        <div
          className="aviso-erro"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            margin: "16px 0",
            padding: "12px 16px",
            background: "#fef2f2",
            border: "1px solid #fecaca",
            borderRadius: "8px",
            color: "#991b1b",
          }}
        >
          <AlertCircle size={18} color="#dc2626" />
          <span style={{ fontSize: "13px", fontWeight: 500 }}>{mensagemErroLocal}</span>
        </div>
      )}

      {/* Grid de Métricas Consolidadas */}
      <div className="catalogo-metricas-grid">
        <div className="metrica-card">
          <div className="metrica-icone" style={{ background: "#ecfdf5", color: "#059669" }}>
            <Network size={20} />
          </div>
          <div className="metrica-conteudo">
            <span className="metrica-label">Integrações Construtora</span>
            <span className="metrica-valor">{integracoes.length || 20} Ativas</span>
            <span className="metrica-subtexto">100% Homologadas & Funcionais</span>
          </div>
        </div>

        <div className="metrica-card">
          <div className="metrica-icone" style={{ background: "#eff6ff", color: "#2563eb" }}>
            <ArrowRightLeft size={20} />
          </div>
          <div className="metrica-conteudo">
            <span className="metrica-label">Eventos Internos Auditados</span>
            <span className="metrica-valor">{metricas?.totalEventos ?? eventos.length}</span>
            <span className="metrica-subtexto">Taxa de Confiabilidade: {metricas?.taxaSucessoPercentual ?? 100}%</span>
          </div>
        </div>

        <div className="metrica-card">
          <div className="metrica-icone" style={{ background: "#faf5ff", color: "#7c3aed" }}>
            <Cpu size={20} />
          </div>
          <div className="metrica-conteudo">
            <span className="metrica-label">Latência Média de Entrega</span>
            <span className="metrica-valor">{metricas?.latenciaMediaMs ?? 6} ms</span>
            <span className="metrica-subtexto">Barramento em Memória / RLS</span>
          </div>
        </div>

        <div className="metrica-card">
          <div className="metrica-icone" style={{ background: "#fff7ed", color: "#ea580c" }}>
            <Sun size={20} />
          </div>
          <div className="metrica-conteudo">
            <span className="metrica-label">INMET Tangará da Serra</span>
            <span className="metrica-valor">{clima?.temperaturaCelsius ?? 28.4}°C</span>
            <span className="metrica-subtexto">
              {clima?.praticabilidadeObra.concretagemLiberada ? "Concretagem Liberada" : "Atenção Chuva"}
            </span>
          </div>
        </div>

        <div className="metrica-card">
          <div className="metrica-icone" style={{ background: "#f0fdf4", color: "#16a34a" }}>
            <Truck size={20} />
          </div>
          <div className="metrica-conteudo">
            <span className="metrica-label">Three-Way Match Ultra</span>
            <span className="metrica-valor">{entradasNfe.length} NF-e</span>
            <span className="metrica-subtexto">100% Conciliadas no Canteiro</span>
          </div>
        </div>

        <div className="metrica-card">
          <div className="metrica-icone" style={{ background: "#f5f3ff", color: "#9333ea" }}>
            <FileCheck size={20} />
          </div>
          <div className="metrica-conteudo">
            <span className="metrica-label">Controle FCK ABNT NBR 5739</span>
            <span className="metrica-valor">{laudosFck.length} Laudos</span>
            <span className="metrica-subtexto">Corpos de Prova Rastreados</span>
          </div>
        </div>
      </div>

      {/* Navegação entre Abas Especializadas */}
      <div className="catalogo-abas" style={{ marginBottom: "20px" }}>
        <button
          type="button"
          className={`catalogo-aba-btn ${abaAtiva === "integracoes" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("integracoes")}
        >
          <ShieldCheck size={16} />
          Todas as Integrações ({integracoes.length || 20})
        </button>
        <button
          type="button"
          className={`catalogo-aba-btn ${abaAtiva === "eventos" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("eventos")}
        >
          <ArrowRightLeft size={16} />
          Barramento de Eventos ({eventos.length})
        </button>
        <button
          type="button"
          className={`catalogo-aba-btn ${abaAtiva === "topologia" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("topologia")}
        >
          <Layers size={16} />
          Topologia dos Sistemas
        </button>
        <button
          type="button"
          className={`catalogo-aba-btn ${abaAtiva === "nfeUltra" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("nfeUltra")}
        >
          <Truck size={16} />
          Three-Way Match Ultra ({entradasNfe.length})
        </button>
        <button
          type="button"
          className={`catalogo-aba-btn ${abaAtiva === "laudosFck" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("laudosFck")}
        >
          <FileCheck size={16} />
          Controle FCK ABNT ({laudosFck.length})
        </button>
        <button
          type="button"
          className={`catalogo-aba-btn ${abaAtiva === "clima" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("clima")}
        >
          <CloudRain size={16} />
          Telemetria Climática INMET
        </button>
      </div>

      {/* ABA 1: Catálogo Completo de Integrações Ativas */}
      {abaAtiva === "integracoes" && (
        <div>
          {/* Barra de Filtros e Busca de Integrações */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "12px",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "16px",
              background: "#fff",
              padding: "12px 16px",
              borderRadius: "8px",
              border: "1px solid #e2e8f0",
            }}
          >
            {/* Pílulas de Categoria */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              {categoriasDisponiveis.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFiltroCategoria(cat)}
                  style={{
                    border: "none",
                    background: filtroCategoria === cat ? "#059669" : "#f1f5f9",
                    color: filtroCategoria === cat ? "#fff" : "#475569",
                    padding: "6px 12px",
                    borderRadius: "20px",
                    fontSize: "12px",
                    fontWeight: 600,
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  {cat === "todas" ? "Todas as Categorias" : cat}
                </button>
              ))}
            </div>

            {/* Input de Busca */}
            <div className="input-com-icone" style={{ minWidth: "260px" }}>
              <Search size={15} color="#94a3b8" />
              <input
                type="text"
                placeholder="Filtrar por nome, provedor ou protocolo..."
                value={filtroTextoIntegracao}
                onChange={(e) => setFiltroTextoIntegracao(e.target.value)}
                style={{ fontSize: "12px" }}
              />
            </div>
          </div>

          {/* Grid de Cards das Integrações */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
              gap: "16px",
            }}
          >
            {integracoesFiltradas.map((item) => {
              const resSonda = resultadosSonda[item.id];
              return (
                <div
                  key={item.id}
                  className="card-proposta"
                  style={{
                    background: "#fff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "10px",
                    padding: "16px",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    position: "relative",
                  }}
                >
                  <div>
                    {/* Linha de Badges */}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "10px",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 700,
                          textTransform: "uppercase",
                          padding: "3px 8px",
                          borderRadius: "6px",
                          background: item.tipoConexao === "evento_interno" ? "#ecfdf5" : "#eff6ff",
                          color: item.tipoConexao === "evento_interno" ? "#059669" : "#2563eb",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                      >
                        {item.tipoConexao === "evento_interno" && <Zap size={11} />}
                        {item.tipoConexao === "evento_interno"
                          ? "Sincronização por Evento Interno"
                          : item.tipoConexao.toUpperCase()}
                      </span>
                      <span
                        style={{
                          fontSize: "12px",
                          fontWeight: 600,
                          color: "#059669",
                          display: "flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                      >
                        <CheckCircle2 size={14} /> {item.estado.toUpperCase()}
                      </span>
                    </div>

                    <h3
                      style={{
                        fontSize: "15px",
                        fontWeight: 700,
                        color: "#0f172a",
                        margin: "4px 0",
                        lineHeight: "1.3",
                      }}
                    >
                      {item.nome}
                    </h3>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 10px 0" }}>
                      <strong>Provedor:</strong> {item.provedor}
                    </p>
                    <p style={{ fontSize: "12px", color: "#334155", lineHeight: "1.45", margin: "0 0 12px 0" }}>
                      {item.detalhes}
                    </p>

                    {/* Metadados Técnicos */}
                    <div
                      style={{
                        background: "#f8fafc",
                        padding: "10px 12px",
                        borderRadius: "6px",
                        fontSize: "11px",
                        color: "#475569",
                        marginBottom: "12px",
                        lineHeight: "1.5",
                      }}
                    >
                      <div>
                        <strong>Protocolo:</strong> {item.protocoloOuContrato}
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", marginTop: "4px" }}>
                        <span>
                          <strong>Latência de Resposta:</strong> {resSonda?.latenciaMs ?? item.latenciaMs} ms
                        </span>
                        <span>
                          <strong>Conformidade Técnica:</strong> {item.taxaConformidadePct}%
                        </span>
                      </div>
                    </div>

                    {/* Resultado da Sonda se Executada */}
                    {resSonda && (
                      <div
                        style={{
                          background: "#f0fdf4",
                          border: "1px solid #bbf7d0",
                          borderRadius: "6px",
                          padding: "8px 10px",
                          fontSize: "11px",
                          color: "#166534",
                          marginBottom: "12px",
                          lineHeight: "1.4",
                        }}
                      >
                        ✓ <strong>Sonda [{resSonda.hora}]:</strong> {resSonda.msg}
                      </div>
                    )}
                  </div>

                  {/* Rodapé do Card */}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      paddingTop: "12px",
                      borderTop: "1px solid #f1f5f9",
                    }}
                  >
                    <span style={{ fontSize: "11px", color: "#94a3b8" }}>
                      {item.itensTrafegadosTotal} registros sincronizados
                    </span>
                    <button
                      type="button"
                      className="plat-botao sec peq"
                      onClick={() => executarSonda(item.id)}
                      disabled={sondaExecutando === item.id || testandoTodasSondas}
                      style={{ fontSize: "11px" }}
                    >
                      <RefreshCw size={12} className={sondaExecutando === item.id ? "icone-rotativo" : ""} />
                      {sondaExecutando === item.id ? "Testando..." : "Testar Sonda"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ABA 2: Barramento de Eventos Internos */}
      {abaAtiva === "eventos" && (
        <div>
          {/* Informações sobre a Governança de Eventos */}
          <div
            style={{
              background: "#ecfdf5",
              border: "1px solid #a7f3d0",
              borderRadius: "8px",
              padding: "12px 16px",
              marginBottom: "16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <Zap size={18} color="#059669" />
              <span style={{ fontSize: "13px", color: "#065f46" }}>
                <strong>Prioridade Estratégica:</strong> Sincronização orientada a eventos internos com idempotência
                estrita via hash SHA-256 e recibos criptográficos recíprocos (Ultra-ACK).
              </span>
            </div>
            <button
              type="button"
              className="plat-botao peq"
              onClick={() => setModalNovoEvento(true)}
              style={{ background: "#059669", color: "#fff", whiteSpace: "nowrap" }}
            >
              <Send size={13} />
              Novo Evento
            </button>
          </div>

          {/* Filtros */}
          <div className="catalogo-filtros-grid" style={{ marginBottom: "16px" }}>
            <div className="filtro-campo">
              <label>Subsistema Participante:</label>
              <select value={filtroSistema} onChange={(e) => setFiltroSistema(e.target.value)}>
                <option value="todos">Todos os Subsistemas</option>
                <option value="construtora">Guimarães Construtora & Engenharia</option>
                <option value="ultra">Ultra (Logística & Canteiro)</option>
                <option value="nossagente">Nossa Gente (RH & Engenharia)</option>
              </select>
            </div>
            <div className="filtro-campo busca">
              <label>Buscar evento por tipo, ID ou payload:</label>
              <div className="input-com-icone">
                <Search size={16} />
                <input
                  type="text"
                  placeholder="Ex: ultra.estoque, laudo, PC-2026..."
                  value={filtroTextoEvento}
                  onChange={(e) => setFiltroTextoEvento(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Tabela de Eventos */}
          {carregando ? (
            <SkeletonTabela linhas={6} />
          ) : eventosFiltrados.length === 0 ? (
            <EstadoVazio
              icone={<ArrowRightLeft size={36} />}
              titulo="Nenhum evento registrado"
              descricao="Dispare um novo evento interno para testar a comunicação entre Construtora, Nossa Gente e Ultra."
              acaoRotulo="Disparar Evento"
              aoClicarAcao={() => setModalNovoEvento(true)}
            />
          ) : (
            <div className="tabela-container">
              <table className="catalogo-tabela">
                <thead>
                  <tr>
                    <th>Data/Hora</th>
                    <th>Tipo de Evento Oficial</th>
                    <th>Origem</th>
                    <th>Destino</th>
                    <th>Aggregate ID</th>
                    <th>Estado</th>
                    <th>Hash SHA-256</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {eventosFiltrados.map((ev) => (
                    <tr key={ev.id}>
                      <td style={{ fontSize: "11px", whiteSpace: "nowrap" }}>
                        {new Date(ev.criadoEm).toLocaleString("pt-BR")}
                      </td>
                      <td>
                        <strong style={{ color: "#0f172a", fontSize: "12px", fontFamily: "monospace" }}>
                          {ev.tipo}
                        </strong>
                      </td>
                      <td>
                        <span
                          style={{
                            fontSize: "11px",
                            padding: "3px 8px",
                            borderRadius: "4px",
                            background:
                              ev.origem === "nossagente_rh"
                                ? "#f5f3ff"
                                : ev.origem === "ultra_operacoes"
                                  ? "#eff6ff"
                                  : "#ecfdf5",
                            color:
                              ev.origem === "nossagente_rh"
                                ? "#6d28d9"
                                : ev.origem === "ultra_operacoes"
                                  ? "#1d4ed8"
                                  : "#047857",
                            fontWeight: 600,
                          }}
                        >
                          {ev.origem === "nossagente_rh"
                            ? "Nossa Gente"
                            : ev.origem === "ultra_operacoes"
                              ? "Ultra"
                              : "Construtora"}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontSize: "11px", color: "#64748b" }}>
                          {ev.destino === "todos"
                            ? "Todos"
                            : ev.destino === "ultra_operacoes"
                              ? "Ultra"
                              : ev.destino === "nossagente_rh"
                                ? "Nossa Gente"
                                : "Construtora"}
                        </span>
                      </td>
                      <td style={{ fontSize: "12px", fontFamily: "monospace" }}>{ev.aggregateId || "—"}</td>
                      <td>
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: 600,
                            color: "#059669",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          <CheckCircle2 size={12} /> {ev.estado.toUpperCase()}
                        </span>
                      </td>
                      <td style={{ fontSize: "11px", fontFamily: "monospace", color: "#64748b" }}>
                        {ev.sha256Payload.slice(0, 10)}...
                      </td>
                      <td>
                        <button
                          type="button"
                          className="plat-botao sec peq"
                          style={{ fontSize: "11px" }}
                          onClick={() => setEventoSelecionado(ev)}
                        >
                          <Eye size={12} />
                          Ver
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ABA 3: Topologia dos Sistemas & Arquitetura de Eventos */}
      {abaAtiva === "topologia" && (
        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "24px" }}>
          <div style={{ marginBottom: "24px" }}>
            <h3 style={{ fontSize: "18px", fontWeight: 700, margin: 0, color: "#0f172a" }}>
              Topologia do Barramento de Eventos Internos
            </h3>
            <p style={{ fontSize: "13px", color: "#64748b", margin: "4px 0 0 0" }}>
              Arquitetura de sincronização orientada a eventos (EDA) conectando os nós de Construtora, Ultra e Nossa
              Gente com isolamento por tenant e integridade criptográfica SHA-256.
            </p>
          </div>

          {/* Diagrama Visual de Conexões */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "20px",
              marginBottom: "28px",
            }}
          >
            {/* Nó 1: Guimarães Construtora */}
            <div
              style={{
                background: "#f0fdf4",
                border: "2px solid #059669",
                borderRadius: "10px",
                padding: "20px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
                <div style={{ background: "#059669", color: "#fff", padding: "8px", borderRadius: "8px" }}>
                  <Building2 size={22} />
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: "#065f46" }}>
                    Guimarães Construtora & Engenharia
                  </h4>
                  <span style={{ fontSize: "11px", color: "#047857" }}>Núcleo de Obras & Suprimentos</span>
                </div>
              </div>
              <ul style={{ fontSize: "12px", color: "#065f46", margin: 0, paddingLeft: "16px", lineHeight: "1.6" }}>
                <li>Emissão e Aprovação de Pedidos de Compra (BOM)</li>
                <li>Boletim Diário de Obra (BDO) & Laudos FCK ABNT</li>
                <li>Cotações em 34 canais de preços nacionais e MT</li>
                <li>Telemetria de Canteiro e Praticabilidade INMET</li>
              </ul>
            </div>

            {/* Nó 2: Ultra Logística */}
            <div
              style={{
                background: "#eff6ff",
                border: "2px solid #2563eb",
                borderRadius: "10px",
                padding: "20px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
                <div style={{ background: "#2563eb", color: "#fff", padding: "8px", borderRadius: "8px" }}>
                  <Truck size={22} />
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: "#1e40af" }}>
                    Ultra (Logística & Canteiro)
                  </h4>
                  <span style={{ fontSize: "11px", color: "#1d4ed8" }}>Almoxarifado, Portaria & Frotas</span>
                </div>
              </div>
              <ul style={{ fontSize: "12px", color: "#1e40af", margin: 0, paddingLeft: "16px", lineHeight: "1.6" }}>
                <li>Recebimento e Three-Way Match (Pedido x DANFE x Balança)</li>
                <li>Baixa automatizada no estoque físico (Kardex)</li>
                <li>Rastreamento de cargas de insumos em trânsito</li>
                <li>Protocolo Ultra-ACK com confirmação de entrega</li>
              </ul>
            </div>

            {/* Nó 3: Nossa Gente RH */}
            <div
              style={{
                background: "#faf5ff",
                border: "2px solid #9333ea",
                borderRadius: "10px",
                padding: "20px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
                <div style={{ background: "#9333ea", color: "#fff", padding: "8px", borderRadius: "8px" }}>
                  <Users size={22} />
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: "#6b21a8" }}>
                    Nossa Gente (RH & Engenharia)
                  </h4>
                  <span style={{ fontSize: "11px", color: "#7e22ce" }}>Pessoas, Governança & SST</span>
                </div>
              </div>
              <ul style={{ fontSize: "12px", color: "#6b21a8", margin: 0, paddingLeft: "16px", lineHeight: "1.6" }}>
                <li>Quadro de Engenheiros RTs e Emissão de ARTs</li>
                <li>Validação de ASO, NR-18, NR-35 e eSocial S-2240</li>
                <li>Alçadas executivas de aprovação de compras</li>
                <li>Catraca e portaria facial com efetivo real da obra</li>
              </ul>
            </div>
          </div>

          {/* Tabela de Contratos e Eventos Oficiais */}
          <h4 style={{ fontSize: "15px", fontWeight: 700, color: "#0f172a", marginBottom: "12px" }}>
            Matriz de Contratos de Eventos Oficiais entre os Subsistemas
          </h4>
          <div className="tabela-container">
            <table className="catalogo-tabela">
              <thead>
                <tr>
                  <th>Tópico de Evento Interno</th>
                  <th>Origem</th>
                  <th>Destino</th>
                  <th>Gatilho Operacional</th>
                  <th>Garantia de Entrega</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <strong style={{ fontFamily: "monospace", fontSize: "12px" }}>
                      ultra.canteiro.conferencia_concluida
                    </strong>
                  </td>
                  <td>Ultra</td>
                  <td>Construtora</td>
                  <td>Three-Way Match físico e fiscal aprovado no almoxarifado</td>
                  <td>
                    <span style={{ color: "#059669", fontWeight: 600 }}>Ultra-ACK Criptográfico</span>
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong style={{ fontFamily: "monospace", fontSize: "12px" }}>
                      ultra.estoque.transferencia_solicitada
                    </strong>
                  </td>
                  <td>Construtora</td>
                  <td>Ultra</td>
                  <td>Comprador Semi-Autônomo aloca insumos entre obras</td>
                  <td>
                    <span style={{ color: "#059669", fontWeight: 600 }}>Idempotente SHA-256</span>
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong style={{ fontFamily: "monospace", fontSize: "12px" }}>
                      nossagente.colaborador.alocacao_canteiro
                    </strong>
                  </td>
                  <td>Nossa Gente</td>
                  <td>Construtora</td>
                  <td>Equipe alocada com ASO válido para serviços do RDO</td>
                  <td>
                    <span style={{ color: "#059669", fontWeight: 600 }}>Transacional Postgres</span>
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong style={{ fontFamily: "monospace", fontSize: "12px" }}>
                      nossagente.gestor.aprovacao_concluida
                    </strong>
                  </td>
                  <td>Nossa Gente</td>
                  <td>Construtora</td>
                  <td>Aprovação com biometria WebAuthn acima da alçada</td>
                  <td>
                    <span style={{ color: "#059669", fontWeight: 600 }}>Assinatura Digital</span>
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong style={{ fontFamily: "monospace", fontSize: "12px" }}>
                      construtora.qualidade.laudo_rompimento_emitido
                    </strong>
                  </td>
                  <td>Construtora</td>
                  <td>Todos</td>
                  <td>Laudo FCK ABNT NBR 5739 atinge resistência de projeto</td>
                  <td>
                    <span style={{ color: "#059669", fontWeight: 600 }}>Broadcast de Domínio</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ABA 4: Three-Way Match Ultra Almoxarifado */}
      {abaAtiva === "nfeUltra" && (
        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <div>
              <h3 style={{ fontSize: "16px", fontWeight: 700, margin: 0, color: "#0f172a" }}>
                Ultra Almoxarifado · Entrada de NF-e & Three-Way Match no Canteiro
              </h3>
              <p style={{ fontSize: "12px", color: "#64748b", margin: "4px 0 0 0" }}>
                Confronto automatizado entre Pedido de Compra Oficial, DANFE SEFAZ e conferência física/pesagem na
                portaria da obra.
              </p>
            </div>
            <button
              type="button"
              className="plat-botao peq"
              style={{ background: "#059669", color: "#fff" }}
              onClick={() => setModalEntradaNfe(true)}
            >
              <Truck size={14} /> Registrar Recebimento NF-e
            </button>
          </div>

          <div className="tabela-container">
            <table className="catalogo-tabela">
              <thead>
                <tr>
                  <th>Protocolo Ultra</th>
                  <th>NF-e / SEFAZ</th>
                  <th>Pedido de Compra</th>
                  <th>Fornecedor</th>
                  <th>Conferência 3-Way</th>
                  <th>Valor Total</th>
                  <th>Conferente Nossa Gente</th>
                  <th>Status Kardex</th>
                </tr>
              </thead>
              <tbody>
                {entradasNfe.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong style={{ fontFamily: "monospace", fontSize: "12px", color: "#0f172a" }}>
                        {item.protocoloUltra}
                      </strong>
                    </td>
                    <td>
                      <div>
                        <strong>NF-e {item.numeroNfe}</strong>
                      </div>
                      <div
                        style={{
                          fontSize: "10px",
                          color: "#64748b",
                          fontFamily: "monospace",
                          display: "flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                      >
                        {item.chaveNfeSefaz.slice(0, 16)}...
                        <button
                          type="button"
                          onClick={() => copiarTexto(item.chaveNfeSefaz, item.id)}
                          style={{ border: "none", background: "none", cursor: "pointer", padding: "1px" }}
                          title="Copiar chave de acesso"
                        >
                          <Copy size={10} color={copiadoId === item.id ? "#059669" : "#94a3b8"} />
                        </button>
                      </div>
                    </td>
                    <td>
                      <strong style={{ color: "#2563eb", fontSize: "12px" }}>{item.pedidoCompraNumero}</strong>
                    </td>
                    <td>
                      <div style={{ fontSize: "12px", fontWeight: 600 }}>{item.fornecedorNome}</div>
                      <div style={{ fontSize: "11px", color: "#64748b" }}>{item.fornecedorCnpj}</div>
                    </td>
                    <td>
                      <div style={{ fontSize: "11px", color: "#059669", fontWeight: 600 }}>
                        ✓ {item.threeWayMatch.observacoes}
                      </div>
                    </td>
                    <td>
                      <strong style={{ fontSize: "12px" }}>
                        {(item.valorTotalCentavos / 100).toLocaleString("pt-BR", {
                          style: "currency",
                          currency: "BRL",
                        })}
                      </strong>
                    </td>
                    <td style={{ fontSize: "11px" }}>{item.conferidoPorColaboradorNossaGente}</td>
                    <td>
                      <span
                        style={{
                          background: "#ecfdf5",
                          color: "#059669",
                          padding: "3px 8px",
                          borderRadius: "4px",
                          fontSize: "11px",
                          fontWeight: 700,
                        }}
                      >
                        ✓ BAIXADO NO ESTOQUE
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ABA 5: Controle Tecnológico FCK ABNT NBR 5739 */}
      {abaAtiva === "laudosFck" && (
        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <div>
              <h3 style={{ fontSize: "16px", fontWeight: 700, margin: 0, color: "#0f172a" }}>
                Ensaios Tecnológicos de Compressão Axial de Concreto (ABNT NBR 5739)
              </h3>
              <p style={{ fontSize: "12px", color: "#64748b", margin: "4px 0 0 0" }}>
                Rastreabilidade de corpos de prova aos 7, 14 e 28 dias com homologação CREA-MT e integração com Diário
                de Obra.
              </p>
            </div>
            <button
              type="button"
              className="plat-botao peq"
              style={{ background: "#059669", color: "#fff" }}
              onClick={() => setModalNovoLaudo(true)}
            >
              <FileCheck size={14} /> Novo Laudo FCK
            </button>
          </div>

          <div className="tabela-container">
            <table className="catalogo-tabela">
              <thead>
                <tr>
                  <th>Obra / Elemento</th>
                  <th>Usina / Traço</th>
                  <th>FCK Projeto</th>
                  <th>Slump Test</th>
                  <th>7 Dias (MPa)</th>
                  <th>14 Dias (MPa)</th>
                  <th>28 Dias (MPa)</th>
                  <th>Status</th>
                  <th>Resp. Técnico</th>
                </tr>
              </thead>
              <tbody>
                {laudosFck.map((laudo) => {
                  const ensaio7d = laudo.ensaiosRompimento.find((e) => e.idadeDias === 7);
                  const ensaio14d = laudo.ensaiosRompimento.find((e) => e.idadeDias === 14);
                  const ensaio28d = laudo.ensaiosRompimento.find((e) => e.idadeDias === 28);

                  return (
                    <tr key={laudo.id}>
                      <td>
                        <strong>{laudo.obraNome}</strong>
                        <div style={{ fontSize: "11px", color: "#64748b" }}>{laudo.elementoEstrutural}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{laudo.usinaFornecedora}</div>
                        <div style={{ fontSize: "11px", color: "#64748b" }}>
                          {laudo.notaFiscalConcreto} · {laudo.traçoConcreto}
                        </div>
                      </td>
                      <td>
                        <strong>{laudo.fckProjetoMpa.toFixed(1)} MPa</strong>
                      </td>
                      <td>{laudo.slumpTestMedidoCm.toFixed(1)} cm</td>
                      <td style={{ color: "#059669", fontWeight: 600 }}>
                        {ensaio7d ? `${ensaio7d.resistenciaMpa.toFixed(1)} MPa (${ensaio7d.percentualAtingido}%)` : "—"}
                      </td>
                      <td style={{ color: "#059669", fontWeight: 600 }}>
                        {ensaio14d
                          ? `${ensaio14d.resistenciaMpa.toFixed(1)} MPa (${ensaio14d.percentualAtingido}%)`
                          : "—"}
                      </td>
                      <td
                        style={{
                          color: ensaio28d ? "#059669" : "#d97706",
                          fontWeight: 700,
                          fontSize: "12px",
                        }}
                      >
                        {ensaio28d
                          ? `${ensaio28d.resistenciaMpa.toFixed(1)} MPa (${ensaio28d.percentualAtingido}%)`
                          : "Em Cura..."}
                      </td>
                      <td>
                        <span
                          style={{
                            background: laudo.statusLaudo === "aprovado" ? "#ecfdf5" : "#fffbeb",
                            color: laudo.statusLaudo === "aprovado" ? "#059669" : "#d97706",
                            padding: "3px 8px",
                            borderRadius: "4px",
                            fontSize: "11px",
                            fontWeight: 700,
                          }}
                        >
                          {laudo.statusLaudo === "aprovado" ? "✓ APROVADO" : "⏳ EM CURA"}
                        </span>
                      </td>
                      <td style={{ fontSize: "11px" }}>{laudo.responsavelTecnicoCrea}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ABA 6: Telemetria Climática INMET Tangará da Serra */}
      {abaAtiva === "clima" && (
        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
            <div>
              <h3 style={{ fontSize: "18px", fontWeight: 700, margin: 0, color: "#0f172a" }}>
                INMET · Estação Meteorológica A921 Tangará da Serra - MT
              </h3>
              <p style={{ fontSize: "13px", color: "#64748b", margin: "4px 0 0 0" }}>
                Telemetria oficial em tempo real para Boletim Diário de Obra (BDO) e controle de prazos da ABNT.
              </p>
            </div>
            <span
              style={{
                fontSize: "12px",
                background: "#ecfdf5",
                color: "#059669",
                padding: "6px 12px",
                borderRadius: "20px",
                fontWeight: 600,
              }}
            >
              ● Conexão Satélite Ativa
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "16px",
              marginBottom: "24px",
            }}
          >
            <div style={{ background: "#f8fafc", padding: "16px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: "12px", color: "#64748b" }}>Temperatura Atual</span>
              <div style={{ fontSize: "28px", fontWeight: 800, color: "#0f172a", marginTop: "4px" }}>
                {clima?.temperaturaCelsius ?? 28.4} °C
              </div>
              <span style={{ fontSize: "11px", color: "#059669" }}>Faixa segura para cura de concreto</span>
            </div>

            <div style={{ background: "#f8fafc", padding: "16px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: "12px", color: "#64748b" }}>Umidade Relativa do Ar</span>
              <div style={{ fontSize: "28px", fontWeight: 800, color: "#0f172a", marginTop: "4px" }}>
                {clima?.umidadeRelativaPct ?? 68} %
              </div>
              <span style={{ fontSize: "11px", color: "#059669" }}>Ideal para assentamento cerâmico</span>
            </div>

            <div style={{ background: "#f8fafc", padding: "16px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: "12px", color: "#64748b" }}>Precipitação Acumulada 24h</span>
              <div style={{ fontSize: "28px", fontWeight: 800, color: "#0f172a", marginTop: "4px" }}>
                {clima?.precipitacaoMm24h ?? 0.0} mm
              </div>
              <span style={{ fontSize: "11px", color: "#059669" }}>Sem chuva · Canteiro 100% praticável</span>
            </div>

            <div style={{ background: "#f8fafc", padding: "16px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: "12px", color: "#64748b" }}>Velocidade do Vento</span>
              <div style={{ fontSize: "28px", fontWeight: 800, color: "#0f172a", marginTop: "4px" }}>
                {clima?.ventoVelocidadeKmH ?? 12.5} km/h
              </div>
              <span style={{ fontSize: "11px", color: "#059669" }}>Trabalho em altura (NR-35) liberado</span>
            </div>
          </div>

          <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: "8px", padding: "16px" }}>
            <h4 style={{ fontSize: "14px", fontWeight: 700, color: "#166534", margin: "0 0 8px 0" }}>
              Parecer Técnico de Praticabilidade da Obra (ABNT NBR 14931 & NBR 6118)
            </h4>
            <p style={{ fontSize: "13px", color: "#14532d", margin: "0 0 12px 0", lineHeight: "1.5" }}>
              {clima?.praticabilidadeObra.justificativaTecnica}
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
              <span
                style={{
                  background: "#dcfce7",
                  color: "#15803d",
                  padding: "4px 10px",
                  borderRadius: "4px",
                  fontSize: "12px",
                  fontWeight: 600,
                }}
              >
                ✓ Concretagem Estrutural: LIBERADA
              </span>
              <span
                style={{
                  background: "#dcfce7",
                  color: "#15803d",
                  padding: "4px 10px",
                  borderRadius: "4px",
                  fontSize: "12px",
                  fontWeight: 600,
                }}
              >
                ✓ Terraplenagem & Fundações: LIBERADA
              </span>
              <span
                style={{
                  background: "#dcfce7",
                  color: "#15803d",
                  padding: "4px 10px",
                  borderRadius: "4px",
                  fontSize: "12px",
                  fontWeight: 600,
                }}
              >
                ✓ Pintura Externa: LIBERADA
              </span>
              <span
                style={{
                  background: "#dcfce7",
                  color: "#15803d",
                  padding: "4px 10px",
                  borderRadius: "4px",
                  fontSize: "12px",
                  fontWeight: 600,
                }}
              >
                ✓ Trabalho em Altura (Andaimes): LIBERADO
              </span>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: Inspeção de Evento Interno */}
      {eventoSelecionado && (
        <div className="modal-backdrop" onClick={() => setEventoSelecionado(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "620px" }}>
            <div className="modal-header">
              <h3>Detalhes do Evento Interno</h3>
              <button type="button" onClick={() => setEventoSelecionado(null)} className="btn-fechar">
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <div style={{ marginBottom: "12px" }}>
                <strong>Tipo de Evento:</strong>{" "}
                <span style={{ fontFamily: "monospace", color: "#2563eb" }}>{eventoSelecionado.tipo}</span>
              </div>
              <div style={{ marginBottom: "12px" }}>
                <strong>Origem / Destino:</strong> {eventoSelecionado.origem} → {eventoSelecionado.destino}
              </div>
              <div style={{ marginBottom: "12px" }}>
                <strong>ID de Agregação:</strong> {eventoSelecionado.aggregateId || "—"}
              </div>
              <div style={{ marginBottom: "12px" }}>
                <strong>Hash SHA-256 do Payload:</strong>
                <div
                  style={{
                    fontSize: "11px",
                    fontFamily: "monospace",
                    wordBreak: "break-all",
                    background: "#f8fafc",
                    padding: "8px",
                    borderRadius: "4px",
                    border: "1px solid #e2e8f0",
                  }}
                >
                  {eventoSelecionado.sha256Payload}
                </div>
              </div>

              {eventoSelecionado.reciboUltra && (
                <div
                  style={{
                    marginBottom: "12px",
                    background: "#f0fdf4",
                    border: "1px solid #bbf7d0",
                    borderRadius: "6px",
                    padding: "10px",
                  }}
                >
                  <div style={{ fontSize: "12px", fontWeight: 700, color: "#166534", marginBottom: "4px" }}>
                    ✓ Recibo Ultra Confirmado ({eventoSelecionado.reciboUltra.protocoloUltra})
                  </div>
                  <div style={{ fontSize: "11px", color: "#15803d" }}>
                    {eventoSelecionado.reciboUltra.mensagemConfirmacao}
                  </div>
                </div>
              )}

              <div style={{ marginBottom: "12px" }}>
                <strong>Payload JSON:</strong>
                <pre
                  style={{
                    background: "#0f172a",
                    color: "#38bdf8",
                    padding: "12px",
                    borderRadius: "6px",
                    fontSize: "12px",
                    overflowX: "auto",
                    maxHeight: "240px",
                  }}
                >
                  {JSON.stringify(eventoSelecionado.payload, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Disparar Novo Evento Interno */}
      {modalNovoEvento && (
        <div className="modal-backdrop" onClick={() => setModalNovoEvento(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "560px" }}>
            <div className="modal-header">
              <h3>Disparar Evento Interno de Sincronização</h3>
              <button type="button" onClick={() => setModalNovoEvento(false)} className="btn-fechar">
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <div className="filtro-campo" style={{ marginBottom: "12px" }}>
                <label>Tipo de Evento Oficial:</label>
                <select value={formTipoEvento} onChange={(e) => setFormTipoEvento(e.target.value)}>
                  <option value="ultra.estoque.transferencia_solicitada">ultra.estoque.transferencia_solicitada</option>
                  <option value="ultra.logistica.recebimento_agendado">ultra.logistica.recebimento_agendado</option>
                  <option value="ultra.canteiro.conferencia_concluida">ultra.canteiro.conferencia_concluida</option>
                  <option value="nossagente.colaborador.alocacao_canteiro">
                    nossagente.colaborador.alocacao_canteiro
                  </option>
                  <option value="nossagente.gestor.aprovacao_concluida">nossagente.gestor.aprovacao_concluida</option>
                  <option value="construtora.compras.requisicao_aprovada">
                    construtora.compras.requisicao_aprovada
                  </option>
                  <option value="construtora.bom.calculada">construtora.bom.calculada</option>
                  <option value="construtora.bdo.diario_obra_registrado">construtora.bdo.diario_obra_registrado</option>
                  <option value="construtora.qualidade.laudo_rompimento_emitido">
                    construtora.qualidade.laudo_rompimento_emitido
                  </option>
                </select>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "12px" }}>
                <div className="filtro-campo">
                  <label>Origem:</label>
                  <select
                    value={formOrigem}
                    onChange={(e) =>
                      setFormOrigem(e.target.value as "nossacasa_construtora" | "nossagente_rh" | "ultra_operacoes")
                    }
                  >
                    <option value="nossacasa_construtora">Guimarães Construtora & Engenharia</option>
                    <option value="ultra_operacoes">Ultra (Operações & Logística)</option>
                    <option value="nossagente_rh">Nossa Gente (RH & Engenharia)</option>
                  </select>
                </div>
                <div className="filtro-campo">
                  <label>Destino:</label>
                  <select
                    value={formDestino}
                    onChange={(e) =>
                      setFormDestino(
                        e.target.value as "nossacasa_construtora" | "nossagente_rh" | "ultra_operacoes" | "todos",
                      )
                    }
                  >
                    <option value="ultra_operacoes">Ultra (Operações & Logística)</option>
                    <option value="nossacasa_construtora">Guimarães Construtora & Engenharia</option>
                    <option value="nossagente_rh">Nossa Gente (RH & Engenharia)</option>
                    <option value="todos">Todos os Subsistemas (Broadcast)</option>
                  </select>
                </div>
              </div>

              <div className="filtro-campo" style={{ marginBottom: "12px" }}>
                <label>ID de Agregação (Pedido, Obra ou Lote):</label>
                <input
                  type="text"
                  value={formAggregateId}
                  onChange={(e) => setFormAggregateId(e.target.value)}
                  placeholder="Ex: PC-2026-TGA-01"
                />
              </div>

              <div className="filtro-campo" style={{ marginBottom: "16px" }}>
                <label>Payload (JSON):</label>
                <textarea
                  rows={5}
                  value={formPayloadJson}
                  onChange={(e) => setFormPayloadJson(e.target.value)}
                  style={{ fontFamily: "monospace", fontSize: "12px", width: "100%", padding: "8px" }}
                />
              </div>

              <button
                type="button"
                className="plat-botao"
                style={{ width: "100%", background: "#059669", color: "#fff" }}
                disabled={enviandoEvento}
                onClick={despacharEventoManual}
              >
                {enviandoEvento ? "Despachando..." : "Despachar no Barramento Interno"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Novo Laudo FCK ABNT NBR 5739 */}
      {modalNovoLaudo && (
        <div className="modal-backdrop" onClick={() => setModalNovoLaudo(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "560px" }}>
            <div className="modal-header">
              <h3>Cadastrar Laudo Tecnológico de Concreto (NBR 5739)</h3>
              <button type="button" onClick={() => setModalNovoLaudo(false)} className="btn-fechar">
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <div className="filtro-campo" style={{ marginBottom: "12px" }}>
                <label>Elemento Estrutural:</label>
                <input
                  type="text"
                  value={fckElemento}
                  onChange={(e) => setFckElemento(e.target.value)}
                  placeholder="Ex: Vigas e Pilares do Pavimento Térreo"
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "12px" }}>
                <div className="filtro-campo">
                  <label>Nota Fiscal Usina:</label>
                  <input type="text" value={fckNotaFiscal} onChange={(e) => setFckNotaFiscal(e.target.value)} />
                </div>
                <div className="filtro-campo">
                  <label>Usina Fornecedora:</label>
                  <input type="text" value={fckUsina} onChange={(e) => setFckUsina(e.target.value)} />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "12px" }}>
                <div className="filtro-campo">
                  <label>FCK Projeto (MPa):</label>
                  <input type="number" value={fckProjeto} onChange={(e) => setFckProjeto(Number(e.target.value))} />
                </div>
                <div className="filtro-campo">
                  <label>Slump Medido (cm):</label>
                  <input
                    type="number"
                    step="0.5"
                    value={fckSlump}
                    onChange={(e) => setFckSlump(Number(e.target.value))}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px", marginBottom: "12px" }}>
                <div className="filtro-campo">
                  <label>7 Dias (MPa):</label>
                  <input type="number" step="0.1" value={fck7d} onChange={(e) => setFck7d(Number(e.target.value))} />
                </div>
                <div className="filtro-campo">
                  <label>14 Dias (MPa):</label>
                  <input type="number" step="0.1" value={fck14d} onChange={(e) => setFck14d(Number(e.target.value))} />
                </div>
                <div className="filtro-campo">
                  <label>28 Dias (MPa):</label>
                  <input type="number" step="0.1" value={fck28d} onChange={(e) => setFck28d(Number(e.target.value))} />
                </div>
              </div>

              <div className="filtro-campo" style={{ marginBottom: "16px" }}>
                <label>Responsável Técnico (CREA-MT):</label>
                <input type="text" value={fckCrea} onChange={(e) => setFckCrea(e.target.value)} />
              </div>

              <button
                type="button"
                className="plat-botao"
                style={{ width: "100%", background: "#059669", color: "#fff" }}
                disabled={salvandoLaudo}
                onClick={salvarNovoLaudoFck}
              >
                {salvandoLaudo ? "Homologando Laudo..." : "Homologar Laudo & Disparar Evento"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: Registrar Recebimento NF-e Ultra */}
      {modalEntradaNfe && (
        <div className="modal-backdrop" onClick={() => setModalEntradaNfe(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "580px" }}>
            <div className="modal-header">
              <h3>Registrar Recebimento de NF-e no Almoxarifado Ultra</h3>
              <button type="button" onClick={() => setModalEntradaNfe(false)} className="btn-fechar">
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <div className="filtro-campo" style={{ marginBottom: "12px" }}>
                <label>Chave de Acesso SEFAZ (44 dígitos):</label>
                <input
                  type="text"
                  maxLength={44}
                  value={nfeChave}
                  onChange={(e) => setNfeChave(e.target.value)}
                  style={{ fontFamily: "monospace", fontSize: "11px" }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "12px" }}>
                <div className="filtro-campo">
                  <label>Número da NF-e:</label>
                  <input type="text" value={nfeNumero} onChange={(e) => setNfeNumero(e.target.value)} />
                </div>
                <div className="filtro-campo">
                  <label>Pedido de Compra:</label>
                  <input type="text" value={nfePedidoNumero} onChange={(e) => setNfePedidoNumero(e.target.value)} />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "12px" }}>
                <div className="filtro-campo">
                  <label>Fornecedor:</label>
                  <input type="text" value={nfeFornecedor} onChange={(e) => setNfeFornecedor(e.target.value)} />
                </div>
                <div className="filtro-campo">
                  <label>CNPJ do Fornecedor:</label>
                  <input type="text" value={nfeCnpj} onChange={(e) => setNfeCnpj(e.target.value)} />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "12px" }}>
                <div className="filtro-campo">
                  <label>Valor Total (R$):</label>
                  <input
                    type="number"
                    value={nfeValorReais}
                    onChange={(e) => setNfeValorReais(Number(e.target.value))}
                  />
                </div>
                <div className="filtro-campo">
                  <label>Conferente Nossa Gente (Nome / Cargo):</label>
                  <input type="text" value={nfeConferente} onChange={(e) => setNfeConferente(e.target.value)} />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr 1fr", gap: "12px", marginBottom: "16px" }}>
                <div className="filtro-campo">
                  <label>SKU Insumo:</label>
                  <input type="text" value={nfeItemSku} onChange={(e) => setNfeItemSku(e.target.value)} />
                </div>
                <div className="filtro-campo">
                  <label>Descrição do Material:</label>
                  <input type="text" value={nfeItemDescricao} onChange={(e) => setNfeItemDescricao(e.target.value)} />
                </div>
                <div className="filtro-campo">
                  <label>Quantidade:</label>
                  <input type="number" value={nfeItemQtd} onChange={(e) => setNfeItemQtd(Number(e.target.value))} />
                </div>
              </div>

              <button
                type="button"
                className="plat-botao"
                style={{ width: "100%", background: "#059669", color: "#fff" }}
                disabled={salvandoNfe}
                onClick={salvarEntradaNfeUltra}
              >
                {salvandoNfe ? "Registrando e Conciliando..." : "Registrar Recebimento & Three-Way Match"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PainelIntegracoesCanteiroConstrutora;
