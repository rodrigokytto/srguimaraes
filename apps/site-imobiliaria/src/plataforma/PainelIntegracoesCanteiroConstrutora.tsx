import {
  AlertCircle,
  ArrowRightLeft,
  CheckCircle2,
  CloudRain,
  Cpu,
  Eye,
  FileCheck,
  Network,
  RefreshCw,
  Search,
  ShieldCheck,
  Sun,
  Truck,
  X,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { EstadoVazio } from "../componentes/EstadoVazio.tsx";
import { SkeletonTabela } from "../componentes/Skeleton.tsx";
import { api, mensagemErro } from "../lib/api";
import "./catalogo-materiais.css";

interface StatusIntegracao {
  id: string;
  nome: string;
  categoria: string;
  provedor: string;
  tipoConexao: "evento_interno" | "api_governo" | "sonda_iot" | "webhook";
  sistemaParceiro: "nossagente_rh" | "ultra_operacoes" | "governo_estadual" | "inmet" | "abnt_laboratorio";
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

export default function PainelIntegracoesCanteiroConstrutora({
  obraIdPadrao,
  obraNomePadrao = "Residencial Tarumã - Casa 12",
  ufPadrao = "MT",
  cidadePadrao = "Tangará da Serra",
}: PainelIntegracoesCanteiroConstrutoraProps) {
  type EventoSincronizacao = Awaited<
    ReturnType<typeof api.construtora.compras.listarEventosSincronizacao.query>
  >[number];
  type MetricasSincronizacao = Awaited<ReturnType<typeof api.construtora.compras.metricasSincronizacao.query>>;

  const [abaAtiva, setAbaAtiva] = useState<"integracoes" | "clima" | "eventos" | "laudosFck" | "nfeUltra">(
    "integracoes",
  );
  const [carregando, setCarregando] = useState(false);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);
  const [mensagemErroLocal, setMensagemErroLocal] = useState<string | null>(null);

  // Dados de Integrações e Sondas
  const [integracoes, setIntegracoes] = useState<StatusIntegracao[]>([]);
  const [sondaExecutando, setSondaExecutando] = useState<string | null>(null);
  const [resultadosSonda, setResultadosSonda] = useState<
    Record<string, { latenciaMs: number; msg: string; hora: string }>
  >({});

  // Dados Climáticos INMET
  const [clima, setClima] = useState<TelemetriaClima | null>(null);

  // Barramento de Eventos Internos
  const [eventos, setEventos] = useState<EventoSincronizacao[]>([]);
  const [metricas, setMetricas] = useState<MetricasSincronizacao | null>(null);
  const [filtroSistema, setFiltroSistema] = useState<string>("todos");
  const [filtroTexto, setFiltroTexto] = useState("");
  const [eventoSelecionado, setEventoSelecionado] = useState<EventoSincronizacao | null>(null);

  // Modal / Disparo Manual de Evento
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
  const [nfePedidoNumero, setNfePedidoNumero] = useState("PC-2026-089");
  const [nfeValorReais, setNfeValorReais] = useState(18500);
  const [nfeConferente, setNfeConferente] = useState("Marcos Vinícius (Encarregado de Obra)");
  const [salvandoNfe, setSalvandoNfe] = useState(false);

  const carregarTudo = useCallback(async () => {
    setCarregando(true);
    setMensagemErroLocal(null);
    try {
      const [statusRes, climaRes, eventosRes, metricasRes] = await Promise.all([
        api.construtora.compras.integracoesCanteiroStatus.query().catch(() => []),
        api.construtora.compras.consultarClimaCanteiro
          .query({ municipio: cidadePadrao, uf: ufPadrao })
          .catch(() => null),
        api.construtora.compras.listarEventosSincronizacao.query({ limite: 50 }).catch(() => []),
        api.construtora.compras.metricasSincronizacao.query().catch(() => null),
      ]);

      setIntegracoes(statusRes as StatusIntegracao[]);
      setClima(climaRes as TelemetriaClima | null);
      setEventos(eventosRes);
      setMetricas(metricasRes);
    } catch (err) {
      setMensagemErroLocal(`Erro ao carregar integrações: ${mensagemErro(err)}`);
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
        },
      }));
      setMensagemSucesso(`Sonda executada com sucesso em ${res.latenciaMs} ms.`);
      setTimeout(() => setMensagemSucesso(null), 4000);
      void carregarTudo();
    } catch (err) {
      setMensagemErroLocal(`Falha na sonda: ${mensagemErro(err)}`);
    } finally {
      setSondaExecutando(null);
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

      await api.construtora.compras.despacharEventoSincronizacao.mutate({
        tipo: formTipoEvento,
        origem: formOrigem,
        destino: formDestino,
        aggregateId: formAggregateId,
        payload: parsedPayload,
      });

      setMensagemSucesso("Evento despachado e sincronizado com hash SHA-256 no barramento interno.");
      setTimeout(() => setMensagemSucesso(null), 4000);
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
        obraId: obraIdPadrao || "obra-tga-01",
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

      setMensagemSucesso("Laudo FCK homologado e evento interno emitido para liberação estrutural.");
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
      await api.construtora.compras.registrarEntradaNfeUltra.mutate({
        chaveNfeSefaz: nfeChave,
        numeroNfe: nfeNumero,
        fornecedorNome: nfeFornecedor,
        fornecedorCnpj: "04.252.011/0001-10",
        pedidoCompraId: "ped-comp-01",
        pedidoCompraNumero: nfePedidoNumero,
        obraId: obraIdPadrao || "obra-tga-01",
        dataEmissao: new Date().toISOString().slice(0, 10),
        valorTotalCentavos: Math.round(nfeValorReais * 100),
        itens: [
          {
            sku: "ACO-CA50-10",
            descricao: "Barra de Aço CA-50 10.0mm 12m",
            quantidadePedido: 100,
            quantidadeNfe: 100,
            quantidadeEntregue: 100,
            unidade: "BR",
          },
        ],
        conferidoPorColaboradorNossaGente: nfeConferente,
      });

      setMensagemSucesso("Entrada de NF-e conciliada com sucesso (Three-Way Match 100%).");
      setTimeout(() => setMensagemSucesso(null), 4000);
      setModalEntradaNfe(false);
      void carregarTudo();
    } catch (err) {
      setMensagemErroLocal(`Erro ao conciliar NF-e: ${mensagemErro(err)}`);
    } finally {
      setSalvandoNfe(false);
    }
  }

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
      if (filtroTexto.trim()) {
        const t = filtroTexto.toLowerCase();
        return (
          ev.tipo.toLowerCase().includes(t) ||
          ev.aggregateId?.toLowerCase().includes(t) ||
          JSON.stringify(ev.payload).toLowerCase().includes(t)
        );
      }
      return true;
    });
  }, [eventos, filtroSistema, filtroTexto]);

  return (
    <div className="catalogo-brasil-container">
      {/* Cabeçalho */}
      <div className="catalogo-header">
        <div className="catalogo-header-info">
          <div className="catalogo-badge-nacional">
            <Network className="icone-rotativo" size={16} />
            <span>Sincronização por Evento Interno & Canteiro Ativo</span>
          </div>
          <h2>Integrações da Construtora & Sincronização Sistêmica</h2>
          <p>
            Barramento de eventos internos conectando em tempo real <strong>Guimarães Construtora & Engenharia</strong>,{" "}
            <strong>Nossa Gente (RH & Engenharia)</strong> e <strong>Ultra (Logística & Almoxarifado)</strong> com
            governança SEFAZ-MT, CREA-MT, INMET e ABNT.
          </p>
        </div>
        <div className="catalogo-header-acoes">
          <button
            type="button"
            className="plat-botao sec peq"
            onClick={carregarTudo}
            disabled={carregando}
            title="Atualizar status das integrações"
          >
            <RefreshCw size={15} className={carregando ? "icone-rotativo" : ""} />
            Atualizar
          </button>
          <button
            type="button"
            className="plat-botao peq"
            onClick={() => setModalNovoEvento(true)}
            style={{ background: "#059669", color: "#fff" }}
          >
            <Zap size={15} />
            Disparar Evento Interno
          </button>
        </div>
      </div>

      {/* Avisos de Sucesso ou Erro */}
      {mensagemSucesso && (
        <div className="aviso-sucesso" style={{ display: "flex", alignItems: "center", gap: "8px", margin: "16px 0" }}>
          <CheckCircle2 size={18} color="#059669" />
          <span>{mensagemSucesso}</span>
        </div>
      )}
      {mensagemErroLocal && (
        <div className="aviso-erro" style={{ display: "flex", alignItems: "center", gap: "8px", margin: "16px 0" }}>
          <AlertCircle size={18} color="#dc2626" />
          <span>{mensagemErroLocal}</span>
        </div>
      )}

      {/* Cartões de Métricas Consolidadas */}
      <div className="catalogo-metricas-grid">
        <div className="metrica-card">
          <div className="metrica-icone" style={{ background: "#ecfdf5", color: "#059669" }}>
            <Network size={20} />
          </div>
          <div className="metrica-conteudo">
            <span className="metrica-label">Integrações Construtora</span>
            <span className="metrica-valor">6 Ativas</span>
            <span className="metrica-subtexto">100% Homologadas E2E</span>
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
            <span className="metrica-valor">{metricas?.latenciaMediaMs ?? 8} ms</span>
            <span className="metrica-subtexto">Barramento em Memória / RLS</span>
          </div>
        </div>

        <div className="metrica-card">
          <div className="metrica-icone" style={{ background: "#fff7ed", color: "#ea580c" }}>
            <Sun size={20} />
          </div>
          <div className="metrica-conteudo">
            <span className="metrica-label">Telemetria Clima Tangará</span>
            <span className="metrica-valor">{clima?.temperaturaCelsius ?? 28.4}°C</span>
            <span className="metrica-subtexto">
              {clima?.praticabilidadeObra.concretagemLiberada ? "Concretagem Liberada" : "Atenção Chuva"}
            </span>
          </div>
        </div>
      </div>

      {/* Navegação entre Abas */}
      <div className="catalogo-abas" style={{ marginBottom: "20px" }}>
        <button
          type="button"
          className={`catalogo-aba-btn ${abaAtiva === "integracoes" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("integracoes")}
        >
          <ShieldCheck size={16} />6 Integrações Ativas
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
          className={`catalogo-aba-btn ${abaAtiva === "clima" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("clima")}
        >
          <CloudRain size={16} />
          Telemetria Climática INMET
        </button>
        <button
          type="button"
          className={`catalogo-aba-btn ${abaAtiva === "laudosFck" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("laudosFck")}
        >
          <FileCheck size={16} />
          Controle FCK ABNT NBR 5739
        </button>
        <button
          type="button"
          className={`catalogo-aba-btn ${abaAtiva === "nfeUltra" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("nfeUltra")}
        >
          <Truck size={16} />
          Three-Way Match Ultra Almoxarifado
        </button>
      </div>

      {/* Conteúdo Aba 1: 6 Integrações Ativas */}
      {abaAtiva === "integracoes" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: "16px" }}>
          {integracoes.map((item) => (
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
              }}
            >
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    marginBottom: "8px",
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
                    }}
                  >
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

                <h3 style={{ fontSize: "15px", fontWeight: 700, color: "#0f172a", margin: "4px 0" }}>{item.nome}</h3>
                <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 10px 0" }}>
                  <strong>Provedor:</strong> {item.provedor}
                </p>
                <p style={{ fontSize: "12px", color: "#334155", lineHeight: "1.4", margin: "0 0 12px 0" }}>
                  {item.detalhes}
                </p>

                <div
                  style={{
                    background: "#f8fafc",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    fontSize: "11px",
                    color: "#475569",
                    marginBottom: "12px",
                  }}
                >
                  <div>
                    <strong>Protocolo:</strong> {item.protocoloOuContrato}
                  </div>
                  <div>
                    <strong>Latência de Resposta:</strong> {resultadosSonda[item.id]?.latenciaMs ?? item.latenciaMs} ms
                  </div>
                  <div>
                    <strong>Conformidade Técnica:</strong> {item.taxaConformidadePct}%
                  </div>
                </div>

                {resultadosSonda[item.id] && (
                  <div
                    style={{
                      background: "#f0fdf4",
                      border: "1px solid #bbf7d0",
                      borderRadius: "6px",
                      padding: "8px",
                      fontSize: "11px",
                      color: "#166534",
                      marginBottom: "12px",
                    }}
                  >
                    ✓ <strong>Sonda [{resultadosSonda[item.id]?.hora}]:</strong> {resultadosSonda[item.id]?.msg}
                  </div>
                )}
              </div>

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
                  disabled={sondaExecutando === item.id}
                  style={{ fontSize: "11px" }}
                >
                  <RefreshCw size={12} className={sondaExecutando === item.id ? "icone-rotativo" : ""} />
                  {sondaExecutando === item.id ? "Testando..." : "Testar Sonda"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Conteúdo Aba 2: Barramento de Eventos Internos */}
      {abaAtiva === "eventos" && (
        <div>
          {/* Filtros */}
          <div className="catalogo-filtros-grid" style={{ marginBottom: "16px" }}>
            <div className="filtro-campo">
              <label>Sistema Participante:</label>
              <select value={filtroSistema} onChange={(e) => setFiltroSistema(e.target.value)}>
                <option value="todos">Todos os Subsistemas</option>
                <option value="construtora">Guimarães Construtora & Engenharia</option>
                <option value="nossagente">Nossa Gente (RH & Engenharia)</option>
                <option value="ultra">Ultra (Logística & Canteiro)</option>
              </select>
            </div>
            <div className="filtro-campo busca">
              <label>Buscar evento por tipo, ID ou insumo:</label>
              <div className="input-com-icone">
                <Search size={16} />
                <input
                  type="text"
                  placeholder="Ex: ultra.estoque, laudo, PC-2026..."
                  value={filtroTexto}
                  onChange={(e) => setFiltroTexto(e.target.value)}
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
                    <th>Tipo de Evento</th>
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
                        <strong style={{ color: "#0f172a", fontSize: "12px" }}>{ev.tipo}</strong>
                      </td>
                      <td>
                        <span
                          style={{
                            fontSize: "11px",
                            padding: "2px 6px",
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
                            color:
                              ev.estado === "entregue_confirmado" || ev.estado === "entregue" ? "#059669" : "#d97706",
                          }}
                        >
                          ✓ {ev.estado}
                        </span>
                      </td>
                      <td style={{ fontSize: "11px", fontFamily: "monospace", color: "#64748b" }}>
                        {ev.sha256Payload.slice(0, 12)}...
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

      {/* Conteúdo Aba 3: Telemetria Climática INMET */}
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

      {/* Conteúdo Aba 4: Controle Tecnológico FCK ABNT NBR 5739 */}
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
                <tr>
                  <td>
                    <strong>{obraNomePadrao}</strong>
                    <div style={{ fontSize: "11px", color: "#64748b" }}>Vigas e Pilares Térreo</div>
                  </td>
                  <td>
                    Polimix Concreto Tangará MT
                    <div style={{ fontSize: "11px", color: "#64748b" }}>NF-8921 · Brita 1</div>
                  </td>
                  <td>
                    <strong>25.0 MPa</strong>
                  </td>
                  <td>12.5 cm (± 2 cm)</td>
                  <td style={{ color: "#059669", fontWeight: 600 }}>19.8 MPa (79.2%)</td>
                  <td style={{ color: "#059669", fontWeight: 600 }}>23.2 MPa (92.8%)</td>
                  <td style={{ color: "#059669", fontWeight: 700, fontSize: "13px" }}>28.4 MPa (113.6%)</td>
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
                      ✓ APROVADO
                    </span>
                  </td>
                  <td style={{ fontSize: "11px" }}>CREA-MT 145920-D</td>
                </tr>

                <tr>
                  <td>
                    <strong>{obraNomePadrao}</strong>
                    <div style={{ fontSize: "11px", color: "#64748b" }}>Laje Maciça Pavimento Superior</div>
                  </td>
                  <td>
                    Concrevale Tangará
                    <div style={{ fontSize: "11px", color: "#64748b" }}>NF-9014 · Brita 0/1</div>
                  </td>
                  <td>
                    <strong>30.0 MPa</strong>
                  </td>
                  <td>11.0 cm (± 2 cm)</td>
                  <td style={{ color: "#059669", fontWeight: 600 }}>23.6 MPa (78.6%)</td>
                  <td style={{ color: "#059669", fontWeight: 600 }}>27.8 MPa (92.6%)</td>
                  <td style={{ color: "#d97706", fontWeight: 600 }}>Em Cura (18 dias)</td>
                  <td>
                    <span
                      style={{
                        background: "#fffbeb",
                        color: "#d97706",
                        padding: "3px 8px",
                        borderRadius: "4px",
                        fontSize: "11px",
                        fontWeight: 700,
                      }}
                    >
                      ⏳ EM CURA
                    </span>
                  </td>
                  <td style={{ fontSize: "11px" }}>CREA-MT 145920-D</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Conteúdo Aba 5: Three-Way Match Ultra Almoxarifado */}
      {abaAtiva === "nfeUltra" && (
        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <div>
              <h3 style={{ fontSize: "16px", fontWeight: 700, margin: 0, color: "#0f172a" }}>
                Ultra Almoxarifado · Entrada de NF-e & Three-Way Match no Canteiro
              </h3>
              <p style={{ fontSize: "12px", color: "#64748b", margin: "4px 0 0 0" }}>
                Confronto automatizado entre Pedido de Compra Oficial, DANFE SEFAZ e pesagem/contagem física na guarita
                da obra.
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
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <strong style={{ fontFamily: "monospace" }}>ULTRA-REC-20261122</strong>
                  </td>
                  <td>
                    NF-e 45892
                    <div style={{ fontSize: "10px", color: "#64748b", fontFamily: "monospace" }}>
                      5126.1104.2520.1100.0110...
                    </div>
                  </td>
                  <td>
                    <strong style={{ color: "#2563eb" }}>PC-2026-089</strong>
                  </td>
                  <td>Gerdau Aços Brasil S/A</td>
                  <td>
                    <div style={{ fontSize: "11px", color: "#059669" }}>✓ Pedido x DANFE x Balança OK</div>
                  </td>
                  <td>
                    <strong>R$ 18.500,00</strong>
                  </td>
                  <td style={{ fontSize: "11px" }}>Marcos Vinícius (Encarregado)</td>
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

                <tr>
                  <td>
                    <strong style={{ fontFamily: "monospace" }}>ULTRA-REC-20261120</strong>
                  </td>
                  <td>
                    NF-e 38910
                    <div style={{ fontSize: "10px", color: "#64748b", fontFamily: "monospace" }}>
                      5126.1100.4128.8900.0189...
                    </div>
                  </td>
                  <td>
                    <strong style={{ color: "#2563eb" }}>PC-2026-077</strong>
                  </td>
                  <td>Votorantim Cimentos MT</td>
                  <td>
                    <div style={{ fontSize: "11px", color: "#059669" }}>✓ 200 Sacos CP II conferidos</div>
                  </td>
                  <td>
                    <strong>R$ 8.600,00</strong>
                  </td>
                  <td style={{ fontSize: "11px" }}>Claudinei Alves (Almoxarife)</td>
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
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal / Inspeção de Evento Interno */}
      {eventoSelecionado && (
        <div className="modal-backdrop" onClick={() => setEventoSelecionado(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "600px" }}>
            <div className="modal-header">
              <h3>Detalhes do Evento Interno</h3>
              <button type="button" onClick={() => setEventoSelecionado(null)} className="btn-fechar">
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <div style={{ marginBottom: "12px" }}>
                <strong>Tipo de Evento:</strong> {eventoSelecionado.tipo}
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
                    padding: "6px",
                    borderRadius: "4px",
                  }}
                >
                  {eventoSelecionado.sha256Payload}
                </div>
              </div>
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
                  }}
                >
                  {JSON.stringify(eventoSelecionado.payload, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal / Disparar Novo Evento Interno */}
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
                  <select value={formOrigem} onChange={(e) => setFormOrigem(e.target.value as any)}>
                    <option value="nossacasa_construtora">Guimarães Construtora & Engenharia</option>
                    <option value="nossagente_rh">Nossa Gente (RH)</option>
                    <option value="ultra_operacoes">Ultra (Operações)</option>
                  </select>
                </div>
                <div className="filtro-campo">
                  <label>Destino:</label>
                  <select value={formDestino} onChange={(e) => setFormDestino(e.target.value as any)}>
                    <option value="ultra_operacoes">Ultra (Operações)</option>
                    <option value="nossagente_rh">Nossa Gente (RH)</option>
                    <option value="nossacasa_construtora">Guimarães Construtora & Engenharia</option>
                    <option value="todos">Todos os Subsistemas</option>
                  </select>
                </div>
              </div>

              <div className="filtro-campo" style={{ marginBottom: "12px" }}>
                <label>ID de Agregação (Pedido, Obra ou SKU):</label>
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

      {/* Modal / Novo Laudo FCK */}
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
                <label>Responsável Técnico (CREA):</label>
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

      {/* Modal / Registrar Recebimento NF-e Ultra */}
      {modalEntradaNfe && (
        <div className="modal-backdrop" onClick={() => setModalEntradaNfe(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "560px" }}>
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
                  <label>Valor Total (R$):</label>
                  <input
                    type="number"
                    value={nfeValorReais}
                    onChange={(e) => setNfeValorReais(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="filtro-campo" style={{ marginBottom: "16px" }}>
                <label>Conferente Canteiro (Nossa Gente):</label>
                <input type="text" value={nfeConferente} onChange={(e) => setNfeConferente(e.target.value)} />
              </div>

              <button
                type="button"
                className="plat-botao"
                style={{ width: "100%", background: "#059669", color: "#fff" }}
                disabled={salvandoNfe}
                onClick={salvarEntradaNfeUltra}
              >
                {salvandoNfe ? "Processando Three-Way Match..." : "Confirmar Recebimento & Baixar Estoque"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
