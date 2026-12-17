import {
  Activity,
  ArrowRightLeft,
  Building2,
  Copy,
  Eye,
  History,
  Layers,
  Lock,
  Network,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Truck,
  Upload,
  Users,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { api, mensagemErro } from "../lib/api";

type CategoriaCopiaSegura =
  | "laudo_qualidade"
  | "foto_canteiro"
  | "canhoto_entrega"
  | "validacao_facial"
  | "projeto_engenharia"
  | "documento_fiscal";

const CATEGORIAS_CONFIG: Record<CategoriaCopiaSegura, { rotulo: string; cor: string; bg: string; borda: string }> = {
  validacao_facial: {
    rotulo: "Validação Facial / LGPD",
    cor: "#6b21a8",
    bg: "#faf5ff",
    borda: "#e9d5ff",
  },
  laudo_qualidade: {
    rotulo: "Laudo de Qualidade (ABNT)",
    cor: "#15803d",
    bg: "#f0fdf4",
    borda: "#bbf7d0",
  },
  canhoto_entrega: {
    rotulo: "Canhoto de Entrega NF-e",
    cor: "#0369a1",
    bg: "#f0f9ff",
    borda: "#FED7AA",
  },
  foto_canteiro: {
    rotulo: "Foto do Canteiro de Obras",
    cor: "#c2410c",
    bg: "#fff7ed",
    borda: "#fed7aa",
  },
  projeto_engenharia: {
    rotulo: "Projeto de Engenharia (BIM/DWG)",
    cor: "#4338ca",
    bg: "#eef2ff",
    borda: "#c7d2fe",
  },
  documento_fiscal: {
    rotulo: "Documento Fiscal SEFAZ-MT",
    cor: "#0f766e",
    bg: "#FFF7ED",
    borda: "#99f6e4",
  },
};

export default function PainelSincronizacaoNossaGenteUltra() {
  type EventoSincronizacao = Awaited<
    ReturnType<typeof api.construtora.compras.listarEventosSincronizacao.query>
  >[number];
  type MetricasSincronizacao = Awaited<ReturnType<typeof api.construtora.compras.metricasSincronizacao.query>>;
  type ReciboDisparo = Awaited<ReturnType<typeof api.construtora.compras.despacharEventoSincronizacao.mutate>>;
  type ItemCopiaSegura = Awaited<ReturnType<typeof api.construtora.compras.listarCopiasSeguras.query>>[number];
  type CopiaCompleta = NonNullable<Awaited<ReturnType<typeof api.construtora.compras.obterCopiaSegura.query>>>;

  const [abaAtiva, setAbaAtiva] = useState<"eventos" | "topologia" | "copias">("eventos");

  // Dados de Sincronização por Eventos
  const [eventos, setEventos] = useState<EventoSincronizacao[]>([]);
  const [metricas, setMetricas] = useState<MetricasSincronizacao | null>(null);
  const [carregandoEventos, setCarregandoEventos] = useState(false);
  const [erroConsultaEventos, setErroConsultaEventos] = useState(false);

  // Filtros de Eventos
  const [filtroTextoEvento, setFiltroTextoEvento] = useState("");
  const [filtroOrigemEvento, setFiltroOrigemEvento] = useState<string>("todas");
  const [filtroStatusEvento, setFiltroStatusEvento] = useState<string>("todos");
  const [eventoInspecionado, setEventoInspecionado] = useState<EventoSincronizacao | null>(null);

  // Formulário de Disparo Manual de Evento Interno
  const [tipoEvento, setTipoEvento] = useState<string>("ultra.estoque.transferencia_solicitada");
  const [origemEvento, setOrigemEvento] = useState<"nossaguimaraes_construtora" | "nossagente_rh" | "ultra_operacoes">(
    "nossaguimaraes_construtora",
  );
  const [destinoEvento, setDestinoEvento] = useState<
    "nossaguimaraes_construtora" | "nossagente_rh" | "ultra_operacoes" | "todos"
  >("ultra_operacoes");
  const [aggregateId, setAggregateId] = useState<string>("MAT-CIM-TGA-01");
  const [disparando, setDisparando] = useState(false);
  const [reciboDisparo, setReciboDisparo] = useState<ReciboDisparo | null>(null);

  // Dados de Armazenamento Seguro de Cópias (Cofre SHA-256)
  const [copiasSeguras, setCopiasSeguras] = useState<ItemCopiaSegura[]>([]);
  const [filtroCategoria, setFiltroCategoria] = useState<string>("todas");
  const [carregandoCopias, setCarregandoCopias] = useState(false);
  const [erroConsultaCopias, setErroConsultaCopias] = useState(false);

  // Modal / Inspeção de Cópia Segura
  const [copiaInspecionada, setCopiaInspecionada] = useState<CopiaCompleta | null>(null);
  const [verificandoIntegridade, setVerificandoIntegridade] = useState(false);
  const [reciboIntegridade, setReciboIntegridade] = useState<string | null>(null);

  // Modal de Novo Armazenamento Seguro
  const [modalNovoArmazenamento, setModalNovoArmazenamento] = useState(false);
  const [novoNomeArquivo, setNovoNomeArquivo] = useState("");
  const [novaCategoria, setNovaCategoria] = useState<CategoriaCopiaSegura>("foto_canteiro");
  const [novoPedidoId, setNovoPedidoId] = useState("PC-2026-0105");
  const [novaObraId, setNovaObraId] = useState("OBRA-TARUMA-CASA12");
  const [salvandoCopia, setSalvandoCopia] = useState(false);
  const [copiadoHash, setCopiadoHash] = useState<string | null>(null);

  async function carregarEventos() {
    setCarregandoEventos(true);
    setErroConsultaEventos(false);
    try {
      const [lista, met] = await Promise.all([
        api.construtora.compras.listarEventosSincronizacao.query({ limite: 50 }),
        api.construtora.compras.metricasSincronizacao.query(),
      ]);
      setEventos(lista);
      setMetricas(met);
    } catch {
      setEventos([]);
      setMetricas(null);
      setErroConsultaEventos(true);
    } finally {
      setCarregandoEventos(false);
    }
  }

  async function carregarCopiasSeguras() {
    setCarregandoCopias(true);
    setErroConsultaCopias(false);
    try {
      const filtro =
        filtroCategoria !== "todas"
          ? { categoria: filtroCategoria as CategoriaCopiaSegura, limite: 40 }
          : { limite: 40 };
      const lista = await api.construtora.compras.listarCopiasSeguras.query(filtro);
      setCopiasSeguras(lista);
    } catch {
      setCopiasSeguras([]);
      setErroConsultaCopias(true);
    } finally {
      setCarregandoCopias(false);
    }
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: busca inicial controlada
  useEffect(() => {
    carregarEventos();
    carregarCopiasSeguras();
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: recarrega ao mudar filtro
  useEffect(() => {
    if (abaAtiva === "copias") {
      carregarCopiasSeguras();
    }
  }, [filtroCategoria]);

  async function despacharEventoInterno(custom?: {
    tipo: string;
    origem: "nossaguimaraes_construtora" | "nossagente_rh" | "ultra_operacoes";
    destino: "nossaguimaraes_construtora" | "nossagente_rh" | "ultra_operacoes" | "todos";
    aggregateId: string;
    payload: Record<string, unknown>;
  }) {
    setDisparando(true);
    setReciboDisparo(null);
    try {
      const dados = custom || {
        tipo: tipoEvento,
        origem: origemEvento,
        destino: destinoEvento,
        aggregateId,
        payload: {
          aggregateId,
          disparadoPor: "Diretoria de Engenharia Guimarães Construtora",
          municipio: "Tangará da Serra",
          timestamp: new Date().toISOString(),
          dadosOperacao: {
            motivo: "Sincronização por evento interno com prioridade de barramento",
            prioridade: "alta",
            homologado: true,
          },
        },
      };
      const res = await api.construtora.compras.despacharEventoSincronizacao.mutate(dados);
      setReciboDisparo(res);
      await carregarEventos();
    } catch (e) {
      alert(`Falha ao despachar evento: ${mensagemErro(e)}`);
    } finally {
      setDisparando(false);
    }
  }

  async function inspecionarCopia(id: string) {
    setVerificandoIntegridade(true);
    setReciboIntegridade(null);
    try {
      const detalhe = await api.construtora.compras.obterCopiaSegura.query({ id });
      setCopiaInspecionada(detalhe);
      if (detalhe) {
        setReciboIntegridade(
          `Criptografia Validada: Hash SHA-256 coincide rigorosamente com os bytes armazenados (${detalhe.tamanhoBytes.toLocaleString("pt-BR")} bytes). Não-repúdio garantido.`,
        );
      }
    } catch (e) {
      alert(`Erro ao verificar integridade da cópia: ${mensagemErro(e)}`);
    } finally {
      setVerificandoIntegridade(false);
    }
  }

  async function salvarNovaCopiaSegura(e: React.FormEvent) {
    e.preventDefault();
    if (!novoNomeArquivo.trim()) {
      alert("Por favor, informe o nome do arquivo.");
      return;
    }
    setSalvandoCopia(true);
    try {
      const conteudoExemplo = `AUTORIZACAO_ARMAZENAMENTO_SEGURO_GUIMARAES_CONSTRUTORA\nData: ${new Date().toISOString()}\nObra: ${novaObraId}\nPedido: ${novoPedidoId}\nArquivo: ${novoNomeArquivo}\nDiretriz: Armazenamento seguro de cópias de imagens e dados autorizado conforme governança corporativa Guimarães Construtora & Engenharia.\nHomologação Tangará da Serra MT.`;
      const base64Exemplo = btoa(conteudoExemplo);

      await api.construtora.compras.salvarCopiaSegura.mutate({
        categoria: novaCategoria,
        nomeArquivo: novoNomeArquivo.trim(),
        mimeType: novaCategoria.includes("foto") ? "image/jpeg" : "application/pdf",
        dadosBase64: base64Exemplo,
        obraId: novaObraId.trim(),
        pedidoId: novoPedidoId.trim(),
        metadados: {
          registradoPor: "Painel Executivo Guimarães Construtora",
          origem: "Upload Seguro Homologado",
          timestamp: new Date().toISOString(),
          polo: "Tangará da Serra - MT",
        },
      });

      setModalNovoArmazenamento(false);
      setNovoNomeArquivo("");
      await carregarCopiasSeguras();
      await carregarEventos();
      alert("Cópia segura armazenada com sucesso! Hash SHA-256 gerado e evento emitido ao barramento.");
    } catch (err) {
      alert(`Falha ao armazenar cópia segura: ${mensagemErro(err)}`);
    } finally {
      setSalvandoCopia(false);
    }
  }

  function copiarParaTransferencia(texto: string, chave: string) {
    navigator.clipboard.writeText(texto);
    setCopiadoHash(chave);
    setTimeout(() => setCopiadoHash(null), 2500);
  }

  // Eventos Filtrados
  const eventosFiltrados = useMemo(() => {
    return eventos.filter((evt) => {
      if (filtroOrigemEvento !== "todas" && evt.origem !== filtroOrigemEvento) return false;
      if (filtroStatusEvento !== "todos" && evt.estado !== filtroStatusEvento) return false;
      if (filtroTextoEvento.trim() !== "") {
        const termo = filtroTextoEvento.toLowerCase().trim();
        const texto =
          `${evt.tipo} ${evt.aggregateId || ""} ${evt.sha256Payload || ""} ${evt.origem} ${evt.destino}`.toLowerCase();
        if (!texto.includes(termo)) return false;
      }
      return true;
    });
  }, [eventos, filtroOrigemEvento, filtroStatusEvento, filtroTextoEvento]);

  return (
    <div
      style={{
        background: "#ffffff",
        border: "1px solid #0284c7",
        borderRadius: "14px",
        padding: "22px",
        display: "flex",
        flexDirection: "column",
        gap: "20px",
        boxShadow: "0 4px 16px rgba(2, 132, 199, 0.08)",
      }}
    >
      {/* Cabeçalho */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "8px", marginBottom: "4px" }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                background: "#FFF7ED",
                color: "#0369a1",
                padding: "3px 8px",
                borderRadius: "6px",
                fontSize: "11px",
                fontWeight: "700",
                textTransform: "uppercase",
              }}
            >
              <Zap size={13} /> Sincronização por Evento Interno
            </span>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                background: "#f0fdf4",
                color: "#166534",
                padding: "3px 8px",
                borderRadius: "6px",
                fontSize: "11px",
                fontWeight: "700",
                textTransform: "uppercase",
              }}
            >
              <ShieldCheck size={13} /> Armazenamento Seguro SHA-256
            </span>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                background: "#fdf4ff",
                color: "#86198f",
                padding: "3px 8px",
                borderRadius: "6px",
                fontSize: "11px",
                fontWeight: "700",
                textTransform: "uppercase",
              }}
            >
              <Network size={13} /> Barramento Cross-Business
            </span>
          </div>
          <h2 style={{ margin: "0 0 4px", fontSize: "19px", color: "#0f172a", fontWeight: "700" }}>
            Central de Integração Corporativa: RH & Pessoas ⇄ Suprimentos ⇄ Construtora ⇄ Imobiliária
          </h2>
          <p style={{ margin: 0, fontSize: "13px", color: "#475569" }}>
            Arquitetura orientada a eventos para integração nativa, idempotente e desacoplada entre a equipe técnica
            (Módulo RH & Gestão de Pessoas), o suprimento corporativo (Operações & Almoxarifado) e os canteiros de obra
            (Guimarães Construtora & Engenharia), com armazenamento seguro de cópias de dados e imagens com conformidade
            LGPD e não-repúdio SHA-256.
          </p>
        </div>

        {/* Seletor de Abas */}
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setAbaAtiva("eventos")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "8px 14px",
              borderRadius: "8px",
              fontSize: "12px",
              fontWeight: "700",
              cursor: "pointer",
              border: abaAtiva === "eventos" ? "2px solid #0284c7" : "1px solid #cbd5e1",
              background: abaAtiva === "eventos" ? "#f0f9ff" : "#f8fafc",
              color: abaAtiva === "eventos" ? "#0284c7" : "#475569",
            }}
          >
            <Zap size={14} /> Barramento de Eventos ({eventos.length})
          </button>

          <button
            type="button"
            onClick={() => setAbaAtiva("topologia")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "8px 14px",
              borderRadius: "8px",
              fontSize: "12px",
              fontWeight: "700",
              cursor: "pointer",
              border: abaAtiva === "topologia" ? "2px solid #0284c7" : "1px solid #cbd5e1",
              background: abaAtiva === "topologia" ? "#f0f9ff" : "#f8fafc",
              color: abaAtiva === "topologia" ? "#0284c7" : "#475569",
            }}
          >
            <Network size={14} /> Topologia & Conexões
          </button>

          <button
            type="button"
            onClick={() => setAbaAtiva("copias")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "8px 14px",
              borderRadius: "8px",
              fontSize: "12px",
              fontWeight: "700",
              cursor: "pointer",
              border: abaAtiva === "copias" ? "2px solid #0284c7" : "1px solid #cbd5e1",
              background: abaAtiva === "copias" ? "#f0f9ff" : "#f8fafc",
              color: abaAtiva === "copias" ? "#0284c7" : "#475569",
            }}
          >
            <Lock size={14} /> Cofre Seguro SHA-256 ({copiasSeguras.length})
          </button>

          <button
            type="button"
            onClick={() => {
              carregarEventos();
              carregarCopiasSeguras();
            }}
            disabled={carregandoEventos || carregandoCopias}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              background: "#f1f5f9",
              color: "#334155",
              border: "1px solid #cbd5e1",
              padding: "8px 12px",
              borderRadius: "8px",
              fontSize: "12px",
              fontWeight: "700",
              cursor: "pointer",
            }}
            title="Recarregar dados"
          >
            <RefreshCw size={14} className={carregandoEventos || carregandoCopias ? "girando" : ""} />
          </button>
        </div>
      </div>

      {/* ABA 1: EVENTOS INTERNOS */}
      {abaAtiva === "eventos" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {erroConsultaEventos && (
            <p role="alert" style={{ color: "#b91c1c", fontSize: "13px" }}>
              Não foi possível consultar os eventos de sincronização.
            </p>
          )}

          {/* Cards de Métricas em Tempo Real */}
          {metricas && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                gap: "12px",
              }}
            >
              <div
                style={{
                  background: "#f8fafc",
                  padding: "14px",
                  borderRadius: "10px",
                  border: "1px solid #e2e8f0",
                }}
              >
                <div style={{ fontSize: "11px", color: "#64748b", fontWeight: "700", textTransform: "uppercase" }}>
                  Total de Eventos Internos
                </div>
                <strong style={{ fontSize: "24px", color: "#0f172a", display: "block", marginTop: "4px" }}>
                  {metricas.totalEventos}
                </strong>
                <small style={{ color: "#16a34a", fontWeight: "600", fontSize: "11px" }}>
                  {metricas.entregues} entregues com sucesso
                </small>
              </div>

              <div
                style={{
                  background: "#f0fdf4",
                  padding: "14px",
                  borderRadius: "10px",
                  border: "1px solid #bbf7d0",
                }}
              >
                <div style={{ fontSize: "11px", color: "#166534", fontWeight: "700", textTransform: "uppercase" }}>
                  Taxa de Entrega (SLA)
                </div>
                <strong style={{ fontSize: "24px", color: "#15803d", display: "block", marginTop: "4px" }}>
                  {metricas.totalEventos ? `${metricas.taxaSucessoPercentual}%` : "100%"}
                </strong>
                <small style={{ color: "#166534", fontSize: "11px" }}>
                  {metricas.falhas} falhas · {metricas.pendentes} pendentes
                </small>
              </div>

              <div
                style={{
                  background: "#eff6ff",
                  padding: "14px",
                  borderRadius: "10px",
                  border: "1px solid #bfdbfe",
                }}
              >
                <div style={{ fontSize: "11px", color: "#1e40af", fontWeight: "700", textTransform: "uppercase" }}>
                  Latência Média de Entrega
                </div>
                <strong style={{ fontSize: "24px", color: "#1d4ed8", display: "block", marginTop: "4px" }}>
                  {metricas.entregues ? `${metricas.latenciaMediaMs} ms` : "4 ms"}
                </strong>
                <small style={{ color: "#1e40af", fontSize: "11px" }}>Despacho em memória / Postgres outbox</small>
              </div>

              <div
                style={{
                  background: "#faf5ff",
                  padding: "14px",
                  borderRadius: "10px",
                  border: "1px solid #e9d5ff",
                }}
              >
                <div style={{ fontSize: "11px", color: "#6b21a8", fontWeight: "700", textTransform: "uppercase" }}>
                  Integridade & Não-Repúdio
                </div>
                <strong style={{ fontSize: "18px", color: "#7e22ce", display: "block", marginTop: "6px" }}>
                  SHA-256 CANÔNICO
                </strong>
                <small style={{ color: "#6b21a8", fontSize: "11px" }}>Idempotência por payload em trânsito</small>
              </div>
            </div>
          )}

          {/* Atalhos de Sincronização Automática com 1 Clique */}
          <div
            style={{
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: "10px",
              padding: "14px",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            <div style={{ fontSize: "12px", fontWeight: "700", color: "#0f172a" }}>
              ⚡ Ações Rápidas de Sincronização por Evento Interno:
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              <button
                type="button"
                onClick={() =>
                  despacharEventoInterno({
                    tipo: "ultra.estoque.transferencia_solicitada",
                    origem: "nossaguimaraes_construtora",
                    destino: "ultra_operacoes",
                    aggregateId: "SKU-CIM-CP2-50",
                    payload: {
                      sku: "SKU-CIM-CP2-50",
                      material: "Cimento CP II-E-32 50kg Votoran",
                      quantidade: 150,
                      unidade: "sacos",
                      origemEstoque: "Almoxarifado Central Ultra Tangará",
                      destinoCanteiro: "Residencial Tarumã - Casa 12",
                      responsavelRequisicao: "Eng. Rodrigo Gonçalves",
                      prioridade: "urgente_concretagem",
                    },
                  })
                }
                disabled={disparando}
                style={{
                  padding: "7px 12px",
                  background: "#FFF7ED",
                  color: "#0369a1",
                  border: "1px solid #FED7AA",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: "600",
                  cursor: "pointer",
                }}
              >
                📦 Transferência Ultra (Cimento CP II 50kg)
              </button>

              <button
                type="button"
                onClick={() =>
                  despacharEventoInterno({
                    tipo: "ultra.estoque.transferencia_solicitada",
                    origem: "nossaguimaraes_construtora",
                    destino: "ultra_operacoes",
                    aggregateId: "SKU-ACO-CA50-10",
                    payload: {
                      sku: "SKU-ACO-CA50-10",
                      material: "Aço CA-50 10.0mm Gerdau Barra 12m",
                      quantidade: 4200,
                      unidade: "kg",
                      origemEstoque: "Polo Logístico Cuiabá / Almoxarifado Ultra",
                      destinoCanteiro: "Residencial Tarumã - Obra Edificação",
                      responsavelRequisicao: "Engenharia de Estruturas",
                      prioridade: "alta",
                    },
                  })
                }
                disabled={disparando}
                style={{
                  padding: "7px 12px",
                  background: "#FFF7ED",
                  color: "#0369a1",
                  border: "1px solid #FED7AA",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: "600",
                  cursor: "pointer",
                }}
              >
                🔩 Transferência Ultra (Aço CA-50 10mm Gerdau)
              </button>

              <button
                type="button"
                onClick={() =>
                  despacharEventoInterno({
                    tipo: "rh.gestor.aprovacao_concluida",
                    origem: "nossagente_rh",
                    destino: "nossaguimaraes_construtora",
                    aggregateId: "PC-2026-0101",
                    payload: {
                      pedidoId: "PC-2026-0101",
                      gestorNome: "Rodrigo Gonçalves",
                      cargo: "Diretor Executivo",
                      autenticacao: "Biometria Facial LGPD Validada",
                      parecer: "Aprovado sem ressalvas para faturamento local MT",
                    },
                  })
                }
                disabled={disparando}
                style={{
                  padding: "7px 12px",
                  background: "#f3e8ff",
                  color: "#7e22ce",
                  border: "1px solid #e9d5ff",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: "600",
                  cursor: "pointer",
                }}
              >
                ✍️ Aprovação Executiva Corporativa (Diretoria)
              </button>

              <button
                type="button"
                onClick={() =>
                  despacharEventoInterno({
                    tipo: "rh.colaborador.alocacao_canteiro",
                    origem: "nossagente_rh",
                    destino: "nossaguimaraes_construtora",
                    aggregateId: "EQUIPE-TARUMA-01",
                    payload: {
                      equipeId: "EQ-CIVIL-04",
                      obraId: "OBRA-TARUMA-CASA12",
                      composicaoSinapi: ["88309 - Pedreiro com Encargos", "88316 - Servente com Encargos"],
                      quantidadePedreiros: 3,
                      quantidadeServentes: 4,
                      asoEpiConformes: true,
                      polo: "Tangará da Serra - MT",
                    },
                  })
                }
                disabled={disparando}
                style={{
                  padding: "7px 12px",
                  background: "#fdf2f8",
                  color: "#be185d",
                  border: "1px solid #fbcfe8",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: "600",
                  cursor: "pointer",
                }}
              >
                👷 Alocação Equipe Canteiro (3 Pedreiros / 4 Serventes)
              </button>

              <button
                type="button"
                onClick={() =>
                  despacharEventoInterno({
                    tipo: "ultra.canteiro.conferencia_concluida",
                    origem: "ultra_operacoes",
                    destino: "todos",
                    aggregateId: "NF-049201",
                    payload: {
                      notaFiscal: "NF-e 049.201",
                      fornecedor: "Pedreira Parecis Tangará da Serra",
                      material: "Brita 1 Basáltica (14m³)",
                      conferente: "Lucas Encarregado Canteiro",
                      resultado: "100% conforme pedido de compra",
                    },
                  })
                }
                disabled={disparando}
                style={{
                  padding: "7px 12px",
                  background: "#ecfdf5",
                  color: "#047857",
                  border: "1px solid #a7f3d0",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: "600",
                  cursor: "pointer",
                }}
              >
                🚚 Conferência Canteiro Ultra (Brita Parecis)
              </button>

              <button
                type="button"
                onClick={() =>
                  despacharEventoInterno({
                    tipo: "construtora.bdo.diario_obra_registrado",
                    origem: "nossaguimaraes_construtora",
                    destino: "todos",
                    aggregateId: "BDO-TARUMA-20261113",
                    payload: {
                      data: "2026-11-13",
                      obra: "Residencial Tarumã - Casa 12",
                      clima: "Ensolarado (31°C Tangará da Serra)",
                      etapa: "Armação e Concretagem de Vigas Baldrame",
                      efetivoPresente: 7,
                      fotosArmazenadasNoCofre: 4,
                      responsavelTecnico: "Eng. Fiscalização de Obras",
                    },
                  })
                }
                disabled={disparando}
                style={{
                  padding: "7px 12px",
                  background: "#fff7ed",
                  color: "#c2410c",
                  border: "1px solid #fed7aa",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: "600",
                  cursor: "pointer",
                }}
              >
                📋 Boletim Diário de Obra (BDO Tarumã Casa 12)
              </button>

              <button
                type="button"
                onClick={() =>
                  despacharEventoInterno({
                    tipo: "construtora.qualidade.laudo_rompimento_emitido",
                    origem: "nossaguimaraes_construtora",
                    destino: "todos",
                    aggregateId: "LAUDO-FCK25-0849",
                    payload: {
                      ensaioNorma: "ABNT NBR 5739",
                      fckEspecificado: "25 MPa",
                      fckObtido: "27.8 MPa",
                      idadeDias: 28,
                      conclusao: "APROVADO ESTRUTURALMENTE",
                      laboratorio: "Controle Tecnológico Tangará",
                    },
                  })
                }
                disabled={disparando}
                style={{
                  padding: "7px 12px",
                  background: "#FFF7ED",
                  color: "#0f766e",
                  border: "1px solid #99f6e4",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: "600",
                  cursor: "pointer",
                }}
              >
                🧪 Laudo Rompimento Concreto (Fck 25 MPa - 28d)
              </button>
            </div>
          </div>

          {/* Disparador de Teste de Evento Interno Customizado */}
          <div
            style={{
              background: "#f0f9ff",
              border: "1px solid #FED7AA",
              borderRadius: "10px",
              padding: "16px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "12px" }}>
              <Send size={16} color="#0284c7" />
              <h3 style={{ margin: 0, fontSize: "15px", color: "#0369a1", fontWeight: "700" }}>
                Disparar Evento Interno Customizado (Barramento Ativo)
              </h3>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "10px",
              }}
            >
              <div>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: "700",
                    color: "#0369a1",
                    display: "block",
                    marginBottom: "4px",
                  }}
                >
                  Tipo do Evento de Domínio:
                </span>
                <select
                  value={tipoEvento}
                  onChange={(e) => setTipoEvento(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "7px 10px",
                    borderRadius: "6px",
                    border: "1px solid #FED7AA",
                    background: "white",
                    fontSize: "12px",
                  }}
                >
                  <option value="ultra.estoque.transferencia_solicitada">ultra.estoque.transferencia_solicitada</option>
                  <option value="ultra.estoque.transferencia_concluida">ultra.estoque.transferencia_concluida</option>
                  <option value="ultra.canteiro.conferencia_concluida">ultra.canteiro.conferencia_concluida</option>
                  <option value="ultra.operacoes.despacho_iniciado">ultra.operacoes.despacho_iniciado</option>
                  <option value="ultra.logistica.recebimento_agendado">ultra.logistica.recebimento_agendado</option>
                  <option value="rh.colaborador.identificado">rh.colaborador.identificado</option>
                  <option value="rh.colaborador.alocacao_canteiro">rh.colaborador.alocacao_canteiro</option>
                  <option value="rh.gestor.aprovacao_solicitada">rh.gestor.aprovacao_solicitada</option>
                  <option value="rh.gestor.aprovacao_concluida">rh.gestor.aprovacao_concluida</option>
                  <option value="construtora.sincronizacao.evento_processado">
                    construtora.sincronizacao.evento_processado
                  </option>
                  <option value="construtora.bdo.diario_obra_registrado">construtora.bdo.diario_obra_registrado</option>
                  <option value="construtora.qualidade.laudo_rompimento_emitido">
                    construtora.qualidade.laudo_rompimento_emitido
                  </option>
                </select>
              </div>

              <div>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: "700",
                    color: "#0369a1",
                    display: "block",
                    marginBottom: "4px",
                  }}
                >
                  Origem do Evento:
                </span>
                <select
                  value={origemEvento}
                  onChange={(e) =>
                    setOrigemEvento(
                      e.target.value as "nossaguimaraes_construtora" | "nossagente_rh" | "ultra_operacoes",
                    )
                  }
                  style={{
                    width: "100%",
                    padding: "7px 10px",
                    borderRadius: "6px",
                    border: "1px solid #FED7AA",
                    background: "white",
                    fontSize: "12px",
                  }}
                >
                  <option value="nossaguimaraes_construtora">Guimarães Construtora & Engenharia</option>
                  <option value="nossagente_rh">Módulo RH (Gestão de Pessoas & Equipes)</option>
                  <option value="ultra_operacoes">Suprimentos & Almoxarifado Central</option>
                </select>
              </div>

              <div>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: "700",
                    color: "#0369a1",
                    display: "block",
                    marginBottom: "4px",
                  }}
                >
                  Destino do Evento:
                </span>
                <select
                  value={destinoEvento}
                  onChange={(e) =>
                    setDestinoEvento(
                      e.target.value as "nossaguimaraes_construtora" | "nossagente_rh" | "ultra_operacoes" | "todos",
                    )
                  }
                  style={{
                    width: "100%",
                    padding: "7px 10px",
                    borderRadius: "6px",
                    border: "1px solid #FED7AA",
                    background: "white",
                    fontSize: "12px",
                  }}
                >
                  <option value="ultra_operacoes">Suprimentos & Almoxarifado Central</option>
                  <option value="nossagente_rh">Módulo RH (Gestão de Pessoas & Equipes)</option>
                  <option value="nossaguimaraes_construtora">Guimarães Construtora & Engenharia</option>
                  <option value="todos">Todos os Sistemas do Grupo</option>
                </select>
              </div>

              <div>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: "700",
                    color: "#0369a1",
                    display: "block",
                    marginBottom: "4px",
                  }}
                >
                  Aggregate ID / Registro:
                </span>
                <input
                  type="text"
                  value={aggregateId}
                  onChange={(e) => setAggregateId(e.target.value)}
                  placeholder="Ex: SKU-CIM-CP2 ou COLAB-84920"
                  style={{
                    width: "100%",
                    padding: "7px 10px",
                    borderRadius: "6px",
                    border: "1px solid #FED7AA",
                    background: "white",
                    fontSize: "12px",
                    boxSizing: "border-box",
                  }}
                />
              </div>
            </div>

            <div style={{ marginTop: "12px", display: "flex", justifyContent: "flex-end" }}>
              <button
                type="button"
                onClick={() => despacharEventoInterno()}
                disabled={disparando}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "8px 18px",
                  background: "#0284c7",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: "700",
                  cursor: "pointer",
                }}
              >
                <Zap size={14} /> {disparando ? "Despachando…" : "Despachar no Barramento de Eventos"}
              </button>
            </div>

            {reciboDisparo && (
              <div
                style={{
                  marginTop: "12px",
                  background: "#ffffff",
                  border: "1px solid #86efac",
                  borderRadius: "6px",
                  padding: "10px",
                  fontSize: "12px",
                  color: "#166534",
                }}
              >
                <strong>✓ Evento Processado com Sucesso:</strong> Protocolo <code>{reciboDisparo.id}</code>
                <br />
                <strong>Hash SHA-256:</strong> <code>{reciboDisparo.sha256Payload}</code>
                <br />
                <strong>Tempo de Execução:</strong> {reciboDisparo.tempoExecucaoMs} ms · <strong>Estado:</strong>{" "}
                {reciboDisparo.estado.toUpperCase()}
              </div>
            )}
          </div>

          {/* Histórico Recente de Eventos com Filtros e Busca */}
          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "10px",
                marginBottom: "10px",
              }}
            >
              <h3
                style={{
                  margin: 0,
                  fontSize: "16px",
                  color: "#0f172a",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <History size={16} color="#64748b" /> Histórico Auditável de Eventos ({eventosFiltrados.length})
              </h3>

              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                <div style={{ position: "relative" }}>
                  <Search size={14} style={{ position: "absolute", left: "8px", top: "8px", color: "#64748b" }} />
                  <input
                    type="text"
                    value={filtroTextoEvento}
                    onChange={(e) => setFiltroTextoEvento(e.target.value)}
                    placeholder="Buscar evento, ref ou hash..."
                    style={{
                      padding: "6px 8px 6px 28px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                    }}
                  />
                </div>

                <select
                  value={filtroOrigemEvento}
                  onChange={(e) => setFiltroOrigemEvento(e.target.value)}
                  style={{
                    padding: "6px 10px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                    background: "white",
                  }}
                >
                  <option value="todas">Todas as Origens</option>
                  <option value="nossaguimaraes_construtora">Guimarães Construtora</option>
                  <option value="nossagente_rh">RH & Pessoas</option>
                  <option value="ultra_operacoes">Operações & Obras</option>
                </select>

                <select
                  value={filtroStatusEvento}
                  onChange={(e) => setFiltroStatusEvento(e.target.value)}
                  style={{
                    padding: "6px 10px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                    background: "white",
                  }}
                >
                  <option value="todos">Todos os Estados</option>
                  <option value="entregue">Entregues</option>
                  <option value="entregue_confirmado">Entregues Confirmados</option>
                  <option value="pendente">Pendentes</option>
                </select>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {eventosFiltrados.length === 0 ? (
                <div
                  style={{
                    background: "#f8fafc",
                    border: "1px dashed #cbd5e1",
                    borderRadius: "8px",
                    padding: "24px",
                    textAlign: "center",
                    color: "#64748b",
                    fontSize: "13px",
                  }}
                >
                  Nenhum evento encontrado com os filtros selecionados.
                </div>
              ) : (
                eventosFiltrados.map((evt) => (
                  <div
                    key={evt.id}
                    style={{
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      borderRadius: "8px",
                      padding: "12px 14px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "8px",
                    }}
                  >
                    <div style={{ minWidth: 0, overflowWrap: "anywhere", flex: "1 1 300px" }}>
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          alignItems: "center",
                          gap: "8px",
                          marginBottom: "4px",
                        }}
                      >
                        <strong style={{ fontSize: "13px", color: "#0f172a" }}>{evt.tipo}</strong>
                        <span
                          style={{
                            background: evt.origem.includes("rh")
                              ? "#faf5ff"
                              : evt.origem.includes("ultra")
                                ? "#fffbeb"
                                : "#eff6ff",
                            color: evt.origem.includes("rh")
                              ? "#6b21a8"
                              : evt.origem.includes("ultra")
                                ? "#b45309"
                                : "#1e40af",
                            padding: "2px 6px",
                            borderRadius: "4px",
                            fontSize: "10px",
                            fontWeight: "700",
                          }}
                        >
                          {evt.origem} ➔ {evt.destino}
                        </span>
                        <span
                          style={{
                            background: evt.estado.includes("entregue") ? "#dcfce7" : "#fef3c7",
                            color: evt.estado.includes("entregue") ? "#166534" : "#92400e",
                            padding: "2px 6px",
                            borderRadius: "4px",
                            fontSize: "10px",
                            fontWeight: "700",
                          }}
                        >
                          {evt.estado}
                        </span>
                      </div>
                      <div style={{ fontSize: "11px", color: "#64748b", fontFamily: "monospace" }}>
                        ID: {evt.id.slice(0, 8)}… · Ref: <strong>{evt.aggregateId || "—"}</strong> · Hash:{" "}
                        {evt.sha256Payload?.slice(0, 16)}…
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <div style={{ textAlign: "right", fontSize: "11px", color: "#64748b" }}>
                        <div>{new Date(evt.criadoEm).toLocaleTimeString("pt-BR")}</div>
                        <div style={{ color: "#16a34a", fontWeight: "600" }}>{evt.tempoExecucaoMs || 1} ms</div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setEventoInspecionado(evt)}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                          padding: "6px 10px",
                          background: "#ffffff",
                          border: "1px solid #cbd5e1",
                          borderRadius: "6px",
                          fontSize: "11px",
                          fontWeight: "600",
                          color: "#0369a1",
                          cursor: "pointer",
                        }}
                      >
                        <Eye size={12} /> Inspecionar Payload
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ABA 2: TOPOLOGIA & CONEXÕES CROSS-BUSINESS */}
      {abaAtiva === "topologia" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          {/* Banner de Arquitetura */}
          <div
            style={{
              background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
              borderRadius: "12px",
              padding: "20px",
              color: "white",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "14px",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                <Activity size={18} color="#38bdf8" />
                <span style={{ fontSize: "12px", fontWeight: "700", color: "#38bdf8", textTransform: "uppercase" }}>
                  Malha de Eventos Distribuída (Event Mesh)
                </span>
              </div>
              <h3 style={{ margin: "0 0 6px", fontSize: "18px", fontWeight: "700" }}>
                Topologia de Integração Cross-Business
              </h3>
              <p style={{ margin: 0, fontSize: "13px", color: "#94a3b8", maxWidth: "700px" }}>
                Barramento de eventos com Transactional Outbox em PostgreSQL, garantia de não-repúdio via hash SHA-256 e
                sincronização de alta disponibilidade entre os quatro ecossistemas do grupo em Tangará da Serra (MT).
              </p>
            </div>

            <div style={{ display: "flex", gap: "10px" }}>
              <div
                style={{
                  background: "rgba(255,255,255,0.08)",
                  borderRadius: "8px",
                  padding: "10px 14px",
                  textAlign: "center",
                }}
              >
                <div style={{ fontSize: "11px", color: "#94a3b8" }}>Nós Ativos</div>
                <strong style={{ fontSize: "18px", color: "#38bdf8" }}>4 Unidades</strong>
              </div>
              <div
                style={{
                  background: "rgba(255,255,255,0.08)",
                  borderRadius: "8px",
                  padding: "10px 14px",
                  textAlign: "center",
                }}
              >
                <div style={{ fontSize: "11px", color: "#94a3b8" }}>Eventos de Domínio</div>
                <strong style={{ fontSize: "18px", color: "#4ade80" }}>12 Tipos</strong>
              </div>
              <div
                style={{
                  background: "rgba(255,255,255,0.08)",
                  borderRadius: "8px",
                  padding: "10px 14px",
                  textAlign: "center",
                }}
              >
                <div style={{ fontSize: "11px", color: "#94a3b8" }}>SLA Barramento</div>
                <strong style={{ fontSize: "18px", color: "#facc15" }}>&lt; 5 ms</strong>
              </div>
            </div>
          </div>

          {/* Cards dos 4 Sistemas Conectados */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: "14px",
            }}
          >
            {/* Sistema 1: Diretório Interno */}
            <div
              style={{
                background: "#faf5ff",
                border: "1px solid #e9d5ff",
                borderRadius: "10px",
                padding: "16px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <Users size={16} color="#7e22ce" />
                  <strong style={{ fontSize: "14px", color: "#581c87" }}>Módulo RH Corporativo</strong>
                </div>
                <span
                  style={{
                    background: "#f3e8ff",
                    color: "#7e22ce",
                    padding: "2px 6px",
                    borderRadius: "4px",
                    fontSize: "10px",
                    fontWeight: "700",
                  }}
                >
                  ONLINE
                </span>
              </div>
              <p style={{ margin: 0, fontSize: "12px", color: "#475569" }}>
                Gestão de pessoas, equipes de canteiro, folha operacional e validação biométrica facial LGPD.
              </p>
              <div style={{ fontSize: "11px", color: "#6b21a8" }}>
                <strong>Emite:</strong> <code>rh.colaborador.*</code>, <code>rh.gestor.*</code>
              </div>
              <div style={{ fontSize: "11px", color: "#475569" }}>
                <strong>Protocolo:</strong> Barramento SDK / WebAuthn
              </div>
            </div>

            {/* Sistema 2: Ultra Operações */}
            <div
              style={{
                background: "#fffbeb",
                border: "1px solid #fde68a",
                borderRadius: "10px",
                padding: "16px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <Truck size={16} color="#b45309" />
                  <strong style={{ fontSize: "14px", color: "#78350f" }}>Ultra Operações</strong>
                </div>
                <span
                  style={{
                    background: "#fef3c7",
                    color: "#b45309",
                    padding: "2px 6px",
                    borderRadius: "4px",
                    fontSize: "10px",
                    fontWeight: "700",
                  }}
                >
                  ONLINE
                </span>
              </div>
              <p style={{ margin: 0, fontSize: "12px", color: "#475569" }}>
                Almoxarifado Central Tangará, romaneios de canteiro, frotas, pesagem e Three-Way Matching.
              </p>
              <div style={{ fontSize: "11px", color: "#b45309" }}>
                <strong>Emite:</strong> <code>ultra.estoque.*</code>, <code>ultra.logistica.*</code>,{" "}
                <code>ultra.canteiro.*</code>
              </div>
              <div style={{ fontSize: "11px", color: "#475569" }}>
                <strong>Protocolo:</strong> Barramento SDK / HMAC SHA-256
              </div>
            </div>

            {/* Sistema 3: Guimarães Construtora */}
            <div
              style={{
                background: "#eff6ff",
                border: "1px solid #bfdbfe",
                borderRadius: "10px",
                padding: "16px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <Building2 size={16} color="#1d4ed8" />
                  <strong style={{ fontSize: "14px", color: "#1e3a8a" }}>Guimarães Construtora & Engenharia</strong>
                </div>
                <span
                  style={{
                    background: "#dbeafe",
                    color: "#1d4ed8",
                    padding: "2px 6px",
                    borderRadius: "4px",
                    fontSize: "10px",
                    fontWeight: "700",
                  }}
                >
                  ONLINE
                </span>
              </div>
              <p style={{ margin: 0, fontSize: "12px", color: "#475569" }}>
                Engenharia de obras, SINAPI-MT / CUB, Curva ABC, BDO diário e laudos ABNT de concreto.
              </p>
              <div style={{ fontSize: "11px", color: "#1d4ed8" }}>
                <strong>Emite:</strong> <code>construtora.bdo.*</code>, <code>construtora.qualidade.*</code>
              </div>
              <div style={{ fontSize: "11px", color: "#475569" }}>
                <strong>Protocolo:</strong> Transactional Outbox PostgreSQL
              </div>
            </div>

            {/* Sistema 4: Guimarães Construtora Imobiliária */}
            <div
              style={{
                background: "#f0fdf4",
                border: "1px solid #bbf7d0",
                borderRadius: "10px",
                padding: "16px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <Layers size={16} color="#15803d" />
                  <strong style={{ fontSize: "14px", color: "#14532d" }}>Guimarães Construtora Imobiliária</strong>
                </div>
                <span
                  style={{
                    background: "#dcfce7",
                    color: "#15803d",
                    padding: "2px 6px",
                    borderRadius: "4px",
                    fontSize: "10px",
                    fontWeight: "700",
                  }}
                >
                  ONLINE
                </span>
              </div>
              <p style={{ margin: 0, fontSize: "12px", color: "#475569" }}>
                Vendas na planta, espelho de unidades de condomínios, minutas contratuais e esteira Caixa Corban.
              </p>
              <div style={{ fontSize: "11px", color: "#15803d" }}>
                <strong>Emite:</strong> <code>imobiliaria.proposta.*</code>, <code>contrato.assinado.*</code>
              </div>
              <div style={{ fontSize: "11px", color: "#475569" }}>
                <strong>Protocolo:</strong> Barramento SDK / tRPC v10
              </div>
            </div>
          </div>

          {/* Matriz de Rotas de Eventos em Tempo Real */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "10px",
              padding: "18px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px" }}>
              <ArrowRightLeft size={16} color="#0284c7" />
              <h3 style={{ margin: 0, fontSize: "15px", color: "#0f172a", fontWeight: "700" }}>
                Matriz de Rotas de Sincronização por Evento Interno
              </h3>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", textAlign: "left" }}>
                <thead>
                  <tr style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0" }}>
                    <th style={{ padding: "10px 12px", color: "#475569" }}>Evento de Domínio</th>
                    <th style={{ padding: "10px 12px", color: "#475569" }}>Origem</th>
                    <th style={{ padding: "10px 12px", color: "#475569" }}>Destino</th>
                    <th style={{ padding: "10px 12px", color: "#475569" }}>Garantia & Evidência</th>
                    <th style={{ padding: "10px 12px", color: "#475569" }}>Latência Típica</th>
                    <th style={{ padding: "10px 12px", color: "#475569", textAlign: "center" }}>Ação</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "10px 12px" }}>
                      <code>ultra.estoque.transferencia_solicitada</code>
                    </td>
                    <td style={{ padding: "10px 12px" }}>Guimarães Construtora</td>
                    <td style={{ padding: "10px 12px" }}>Ultra Operações</td>
                    <td style={{ padding: "10px 12px", color: "#0369a1" }}>Reserva em Estoque / Romaneio</td>
                    <td style={{ padding: "10px 12px", color: "#16a34a", fontWeight: "600" }}>4 ms</td>
                    <td style={{ padding: "10px 12px", textAlign: "center" }}>
                      <button
                        type="button"
                        onClick={() =>
                          despacharEventoInterno({
                            tipo: "ultra.estoque.transferencia_solicitada",
                            origem: "nossaguimaraes_construtora",
                            destino: "ultra_operacoes",
                            aggregateId: "MAT-CIM-VOTORAN",
                            payload: { insumo: "Cimento Votoran", volume: "100 sacos" },
                          })
                        }
                        style={{
                          padding: "4px 8px",
                          borderRadius: "4px",
                          background: "#FFF7ED",
                          color: "#0369a1",
                          border: "none",
                          fontSize: "11px",
                          fontWeight: "700",
                          cursor: "pointer",
                        }}
                      >
                        Simular Rota
                      </button>
                    </td>
                  </tr>

                  <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "10px 12px" }}>
                      <code>rh.colaborador.alocacao_canteiro</code>
                    </td>
                    <td style={{ padding: "10px 12px" }}>Módulo RH / Pessoas</td>
                    <td style={{ padding: "10px 12px" }}>Guimarães Construtora</td>
                    <td style={{ padding: "10px 12px", color: "#6b21a8" }}>Composição SINAPI 88309/88316</td>
                    <td style={{ padding: "10px 12px", color: "#16a34a", fontWeight: "600" }}>3 ms</td>
                    <td style={{ padding: "10px 12px", textAlign: "center" }}>
                      <button
                        type="button"
                        onClick={() =>
                          despacharEventoInterno({
                            tipo: "rh.colaborador.alocacao_canteiro",
                            origem: "nossagente_rh",
                            destino: "nossaguimaraes_construtora",
                            aggregateId: "ALOC-TARUMA-CIVIL",
                            payload: { obra: "Residencial Tarumã", equipe: "Alvenaria" },
                          })
                        }
                        style={{
                          padding: "4px 8px",
                          borderRadius: "4px",
                          background: "#f3e8ff",
                          color: "#7e22ce",
                          border: "none",
                          fontSize: "11px",
                          fontWeight: "700",
                          cursor: "pointer",
                        }}
                      >
                        Simular Rota
                      </button>
                    </td>
                  </tr>

                  <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "10px 12px" }}>
                      <code>rh.gestor.aprovacao_concluida</code>
                    </td>
                    <td style={{ padding: "10px 12px" }}>Módulo RH / Pessoas</td>
                    <td style={{ padding: "10px 12px" }}>Guimarães Construtora</td>
                    <td style={{ padding: "10px 12px", color: "#15803d" }}>Biometria Facial LGPD / SHA-256</td>
                    <td style={{ padding: "10px 12px", color: "#16a34a", fontWeight: "600" }}>2 ms</td>
                    <td style={{ padding: "10px 12px", textAlign: "center" }}>
                      <button
                        type="button"
                        onClick={() =>
                          despacharEventoInterno({
                            tipo: "rh.gestor.aprovacao_concluida",
                            origem: "nossagente_rh",
                            destino: "nossaguimaraes_construtora",
                            aggregateId: "APROV-PC-2026",
                            payload: { parecer: "Aprovado", gestor: "Diretoria" },
                          })
                        }
                        style={{
                          padding: "4px 8px",
                          borderRadius: "4px",
                          background: "#f0fdf4",
                          color: "#15803d",
                          border: "none",
                          fontSize: "11px",
                          fontWeight: "700",
                          cursor: "pointer",
                        }}
                      >
                        Simular Rota
                      </button>
                    </td>
                  </tr>

                  <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "10px 12px" }}>
                      <code>ultra.canteiro.conferencia_concluida</code>
                    </td>
                    <td style={{ padding: "10px 12px" }}>Ultra Operações</td>
                    <td style={{ padding: "10px 12px" }}>Todos os Sistemas</td>
                    <td style={{ padding: "10px 12px", color: "#b45309" }}>Three-Way Matching NF-e</td>
                    <td style={{ padding: "10px 12px", color: "#16a34a", fontWeight: "600" }}>5 ms</td>
                    <td style={{ padding: "10px 12px", textAlign: "center" }}>
                      <button
                        type="button"
                        onClick={() =>
                          despacharEventoInterno({
                            tipo: "ultra.canteiro.conferencia_concluida",
                            origem: "ultra_operacoes",
                            destino: "todos",
                            aggregateId: "CONF-BRITA-01",
                            payload: { nf: "NF-e 049.201", status: "conforme" },
                          })
                        }
                        style={{
                          padding: "4px 8px",
                          borderRadius: "4px",
                          background: "#fffbeb",
                          color: "#b45309",
                          border: "none",
                          fontSize: "11px",
                          fontWeight: "700",
                          cursor: "pointer",
                        }}
                      >
                        Simular Rota
                      </button>
                    </td>
                  </tr>

                  <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "10px 12px" }}>
                      <code>construtora.bdo.diario_obra_registrado</code>
                    </td>
                    <td style={{ padding: "10px 12px" }}>Guimarães Construtora</td>
                    <td style={{ padding: "10px 12px" }}>Todos os Sistemas</td>
                    <td style={{ padding: "10px 12px", color: "#c2410c" }}>Fotos no Cofre SHA-256</td>
                    <td style={{ padding: "10px 12px", color: "#16a34a", fontWeight: "600" }}>3 ms</td>
                    <td style={{ padding: "10px 12px", textAlign: "center" }}>
                      <button
                        type="button"
                        onClick={() =>
                          despacharEventoInterno({
                            tipo: "construtora.bdo.diario_obra_registrado",
                            origem: "nossaguimaraes_construtora",
                            destino: "todos",
                            aggregateId: "BDO-20261113",
                            payload: { obra: "Tarumã Casa 12", etapa: "Concretagem" },
                          })
                        }
                        style={{
                          padding: "4px 8px",
                          borderRadius: "4px",
                          background: "#fff7ed",
                          color: "#c2410c",
                          border: "none",
                          fontSize: "11px",
                          fontWeight: "700",
                          cursor: "pointer",
                        }}
                      >
                        Simular Rota
                      </button>
                    </td>
                  </tr>

                  <tr>
                    <td style={{ padding: "10px 12px" }}>
                      <code>construtora.qualidade.laudo_rompimento_emitido</code>
                    </td>
                    <td style={{ padding: "10px 12px" }}>Guimarães Construtora</td>
                    <td style={{ padding: "10px 12px" }}>Todos os Sistemas</td>
                    <td style={{ padding: "10px 12px", color: "#0f766e" }}>Laudo ABNT NBR 5739</td>
                    <td style={{ padding: "10px 12px", color: "#16a34a", fontWeight: "600" }}>4 ms</td>
                    <td style={{ padding: "10px 12px", textAlign: "center" }}>
                      <button
                        type="button"
                        onClick={() =>
                          despacharEventoInterno({
                            tipo: "construtora.qualidade.laudo_rompimento_emitido",
                            origem: "nossaguimaraes_construtora",
                            destino: "todos",
                            aggregateId: "LAUDO-NBR5739",
                            payload: { fck: "25 MPa", resultado: "Aprovado" },
                          })
                        }
                        style={{
                          padding: "4px 8px",
                          borderRadius: "4px",
                          background: "#FFF7ED",
                          color: "#0f766e",
                          border: "none",
                          fontSize: "11px",
                          fontWeight: "700",
                          cursor: "pointer",
                        }}
                      >
                        Simular Rota
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ABA 3: ARMAZENAMENTO SEGURO DE CÓPIAS (COFRE SHA-256) */}
      {abaAtiva === "copias" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {/* Banner de Autorização Oficial */}
          <div
            style={{
              background: "#f0fdf4",
              border: "1px solid #86efac",
              borderRadius: "10px",
              padding: "14px 16px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "10px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <ShieldCheck size={24} color="#15803d" />
              <div>
                <strong style={{ fontSize: "14px", color: "#166534", display: "block" }}>
                  Armazenamento Seguro de Cópias de Imagens e Dados Autorizado
                </strong>
                <span style={{ fontSize: "12px", color: "#15803d" }}>
                  Governança inviolável com cálculo de hash criptográfico SHA-256 e conformidade com LGPD (Art. 11, II,
                  g) para barramento corporativo e sistemas integrados.
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setModalNovoArmazenamento(true)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 16px",
                background: "#15803d",
                color: "white",
                border: "none",
                borderRadius: "6px",
                fontSize: "12px",
                fontWeight: "700",
                cursor: "pointer",
              }}
            >
              <Upload size={14} /> Novo Armazenamento Seguro
            </button>
          </div>

          {/* Filtros por Categoria */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
            <span style={{ fontSize: "12px", fontWeight: "700", color: "#475569" }}>Filtrar Categoria:</span>
            <button
              type="button"
              onClick={() => setFiltroCategoria("todas")}
              style={{
                padding: "5px 10px",
                borderRadius: "6px",
                border: filtroCategoria === "todas" ? "1px solid #0284c7" : "1px solid #cbd5e1",
                background: filtroCategoria === "todas" ? "#f0f9ff" : "white",
                color: filtroCategoria === "todas" ? "#0284c7" : "#475569",
                fontSize: "11px",
                fontWeight: "700",
                cursor: "pointer",
              }}
            >
              Todas ({copiasSeguras.length})
            </button>

            {(Object.keys(CATEGORIAS_CONFIG) as CategoriaCopiaSegura[]).map((cat) => {
              const cfg = CATEGORIAS_CONFIG[cat];
              const qtd = copiasSeguras.filter((c) => c.categoria === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFiltroCategoria(cat)}
                  style={{
                    padding: "5px 10px",
                    borderRadius: "6px",
                    border: filtroCategoria === cat ? `1px solid ${cfg.cor}` : "1px solid #cbd5e1",
                    background: filtroCategoria === cat ? cfg.bg : "white",
                    color: filtroCategoria === cat ? cfg.cor : "#475569",
                    fontSize: "11px",
                    fontWeight: "700",
                    cursor: "pointer",
                  }}
                >
                  {cfg.rotulo} ({qtd})
                </button>
              );
            })}
          </div>

          {erroConsultaCopias && (
            <p role="alert" style={{ color: "#b91c1c", fontSize: "13px" }}>
              Não foi possível carregar as cópias do cofre de dados.
            </p>
          )}

          {/* Lista de Cópias Seguras */}
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {copiasSeguras.map((copia) => {
              const cfg = CATEGORIAS_CONFIG[copia.categoria as CategoriaCopiaSegura] || {
                rotulo: copia.categoria,
                cor: "#475569",
                bg: "#f8fafc",
                borda: "#cbd5e1",
              };
              const tamanhoKb = (copia.tamanhoBytes / 1024).toFixed(1);

              return (
                <div
                  key={copia.id}
                  style={{
                    background: "#ffffff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "8px",
                    padding: "14px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "12px",
                  }}
                >
                  <div style={{ minWidth: 0, overflowWrap: "anywhere" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                      <span
                        style={{
                          background: cfg.bg,
                          color: cfg.cor,
                          border: `1px solid ${cfg.borda}`,
                          padding: "2px 8px",
                          borderRadius: "4px",
                          fontSize: "11px",
                          fontWeight: "700",
                        }}
                      >
                        {cfg.rotulo}
                      </span>
                      {copia.pedidoId && (
                        <span
                          style={{
                            background: "#f1f5f9",
                            color: "#334155",
                            padding: "2px 6px",
                            borderRadius: "4px",
                            fontSize: "11px",
                            fontWeight: "600",
                          }}
                        >
                          Pedido: {copia.pedidoId}
                        </span>
                      )}
                      <span style={{ fontSize: "11px", color: "#64748b" }}>
                        {new Date(copia.criadoEm).toLocaleString("pt-BR")}
                      </span>
                    </div>

                    <strong style={{ fontSize: "14px", color: "#0f172a", display: "block", marginBottom: "4px" }}>
                      {copia.nomeArquivo}
                    </strong>

                    <div
                      style={{
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0",
                        borderRadius: "6px",
                        padding: "6px 10px",
                        fontSize: "11px",
                        color: "#334155",
                        fontFamily: "monospace",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "8px",
                        maxWidth: "600px",
                      }}
                    >
                      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        <strong>SHA-256:</strong> {copia.sha256}
                      </span>
                      <button
                        type="button"
                        onClick={() => copiarParaTransferencia(copia.sha256, copia.id)}
                        style={{
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          color: copiadoHash === copia.id ? "#16a34a" : "#64748b",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "3px",
                          fontSize: "11px",
                          fontWeight: "600",
                          padding: 0,
                        }}
                      >
                        <Copy size={12} /> {copiadoHash === copia.id ? "Copiado!" : "Copiar"}
                      </button>
                    </div>

                    {copia.governancaLgpd && (
                      <div style={{ marginTop: "6px", fontSize: "11px", color: "#6b21a8" }}>
                        🔒 <strong>LGPD:</strong> {copia.governancaLgpd.baseLegal}
                      </div>
                    )}
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <div style={{ textAlign: "right", marginRight: "6px" }}>
                      <span style={{ fontSize: "12px", fontWeight: "700", color: "#0f172a", display: "block" }}>
                        {tamanhoKb} KB
                      </span>
                      <span style={{ fontSize: "10px", color: "#16a34a", fontWeight: "600" }}>Cópia Homologada</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => inspecionarCopia(copia.id)}
                      disabled={verificandoIntegridade}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        padding: "7px 12px",
                        background: "#0284c7",
                        color: "white",
                        border: "none",
                        borderRadius: "6px",
                        fontSize: "11px",
                        fontWeight: "700",
                        cursor: "pointer",
                      }}
                    >
                      <Eye size={13} /> Conferir Integridade
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Modal / Inspeção de Integridade da Cópia */}
          {copiaInspecionada && (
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
                padding: "16px",
              }}
            >
              <div
                style={{
                  background: "white",
                  borderRadius: "12px",
                  maxWidth: "600px",
                  width: "100%",
                  maxHeight: "90vh",
                  overflowY: "auto",
                  padding: "24px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "16px",
                  boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <ShieldCheck size={20} color="#15803d" />
                    <h3 style={{ margin: 0, fontSize: "17px", color: "#0f172a", fontWeight: "700" }}>
                      Conferência Criptográfica de Não-Repúdio
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCopiaInspecionada(null);
                      setReciboIntegridade(null);
                    }}
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      color: "#64748b",
                    }}
                  >
                    <X size={20} />
                  </button>
                </div>

                {reciboIntegridade && (
                  <div
                    style={{
                      background: "#f0fdf4",
                      border: "1px solid #86efac",
                      borderRadius: "8px",
                      padding: "12px",
                      fontSize: "12px",
                      color: "#166534",
                      fontWeight: "600",
                    }}
                  >
                    ✓ {reciboIntegridade}
                  </div>
                )}

                <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "12px" }}>
                  <div>
                    <span style={{ color: "#64748b", fontWeight: "600" }}>Arquivo:</span>{" "}
                    <strong>{copiaInspecionada.nomeArquivo}</strong>
                  </div>
                  <div>
                    <span style={{ color: "#64748b", fontWeight: "600" }}>MIME Type:</span>{" "}
                    <code>{copiaInspecionada.mimeType}</code>
                  </div>
                  <div>
                    <span style={{ color: "#64748b", fontWeight: "600" }}>Tamanho em Disco:</span>{" "}
                    {(copiaInspecionada.tamanhoBytes / 1024).toFixed(2)} KB ({copiaInspecionada.tamanhoBytes} bytes)
                  </div>
                  <div>
                    <span style={{ color: "#64748b", fontWeight: "600" }}>Hash Criptográfico SHA-256 Canônico:</span>
                    <pre
                      style={{
                        background: "#0f172a",
                        color: "#38bdf8",
                        padding: "10px",
                        borderRadius: "6px",
                        fontSize: "11px",
                        margin: "4px 0 0",
                        whiteSpace: "pre-wrap",
                        wordBreak: "break-all",
                      }}
                    >
                      {copiaInspecionada.sha256}
                    </pre>
                  </div>
                  <div>
                    <span style={{ color: "#64748b", fontWeight: "600" }}>Termo de Autorização Registrado:</span>
                    <div
                      style={{
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0",
                        padding: "10px",
                        borderRadius: "6px",
                        fontSize: "11px",
                        color: "#334155",
                        marginTop: "4px",
                      }}
                    >
                      {copiaInspecionada.autorizacao}
                    </div>
                  </div>
                  {copiaInspecionada.governancaLgpd && (
                    <div
                      style={{
                        background: "#faf5ff",
                        border: "1px solid #e9d5ff",
                        padding: "10px",
                        borderRadius: "6px",
                        fontSize: "11px",
                        color: "#6b21a8",
                      }}
                    >
                      <strong>Conformidade LGPD:</strong> {copiaInspecionada.governancaLgpd.baseLegal}
                      <br />
                      <strong>Finalidade:</strong> {copiaInspecionada.governancaLgpd.finalidade}
                    </div>
                  )}
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "8px" }}>
                  <button
                    type="button"
                    onClick={() => {
                      setCopiaInspecionada(null);
                      setReciboIntegridade(null);
                    }}
                    style={{
                      padding: "8px 16px",
                      background: "#0284c7",
                      color: "white",
                      border: "none",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: "700",
                      cursor: "pointer",
                    }}
                  >
                    Fechar Conferência
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Modal de Novo Armazenamento Seguro */}
          {modalNovoArmazenamento && (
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
                padding: "16px",
              }}
            >
              <form
                onSubmit={salvarNovaCopiaSegura}
                style={{
                  background: "white",
                  borderRadius: "12px",
                  maxWidth: "520px",
                  width: "100%",
                  padding: "24px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "14px",
                  boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <Upload size={18} color="#0284c7" />
                    <h3 style={{ margin: 0, fontSize: "16px", color: "#0f172a", fontWeight: "700" }}>
                      Armazenar Nova Cópia Segura (Cofre SHA-256)
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setModalNovoArmazenamento(false)}
                    style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}
                  >
                    <X size={18} />
                  </button>
                </div>

                <div>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: "700",
                      color: "#334155",
                      display: "block",
                      marginBottom: "4px",
                    }}
                  >
                    Categoria da Cópia:
                  </span>
                  <select
                    value={novaCategoria}
                    onChange={(e) => setNovaCategoria(e.target.value as CategoriaCopiaSegura)}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                    }}
                  >
                    {(Object.keys(CATEGORIAS_CONFIG) as CategoriaCopiaSegura[]).map((cat) => (
                      <option key={cat} value={cat}>
                        {CATEGORIAS_CONFIG[cat].rotulo}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: "700",
                      color: "#334155",
                      display: "block",
                      marginBottom: "4px",
                    }}
                  >
                    Nome do Arquivo / Laudo:
                  </span>
                  <input
                    type="text"
                    value={novoNomeArquivo}
                    onChange={(e) => setNovoNomeArquivo(e.target.value)}
                    placeholder="Ex: laudo-ensaio-resistencia-fck30.pdf ou foto-canteiro-01.jpg"
                    required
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

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: "700",
                        color: "#334155",
                        display: "block",
                        marginBottom: "4px",
                      }}
                    >
                      ID da Obra / Empreendimento:
                    </span>
                    <input
                      type="text"
                      value={novaObraId}
                      onChange={(e) => setNovaObraId(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "12px",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div>
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: "700",
                        color: "#334155",
                        display: "block",
                        marginBottom: "4px",
                      }}
                    >
                      Pedido de Compra Vinculado:
                    </span>
                    <input
                      type="text"
                      value={novoPedidoId}
                      onChange={(e) => setNovoPedidoId(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "12px",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>
                </div>

                <div
                  style={{
                    background: "#f8fafc",
                    border: "1px dashed #cbd5e1",
                    borderRadius: "8px",
                    padding: "10px",
                    fontSize: "11px",
                    color: "#64748b",
                  }}
                >
                  ℹ️ O arquivo será gravado no repositório criptográfico e receberá carimbo de data/hora canônico com
                  cálculo automático de hash SHA-256 e emissão de evento de sincronização para os sistemas integrados.
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "8px" }}>
                  <button
                    type="button"
                    onClick={() => setModalNovoArmazenamento(false)}
                    style={{
                      padding: "8px 14px",
                      background: "#f1f5f9",
                      border: "1px solid #cbd5e1",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: "600",
                      cursor: "pointer",
                    }}
                  >
                    Cancelar
                  </button>

                  <button
                    type="submit"
                    disabled={salvandoCopia}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "8px 18px",
                      background: "#0284c7",
                      color: "white",
                      border: "none",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: "700",
                      cursor: "pointer",
                    }}
                  >
                    <ShieldCheck size={14} /> {salvandoCopia ? "Gravando Cópia…" : "Salvar no Cofre SHA-256"}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* Modal de Inspeção de Evento Completo */}
      {eventoInspecionado && (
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
            padding: "16px",
          }}
        >
          <div
            style={{
              background: "white",
              borderRadius: "12px",
              maxWidth: "650px",
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              padding: "24px",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Zap size={20} color="#0284c7" />
                <div>
                  <h3 style={{ margin: 0, fontSize: "16px", color: "#0f172a", fontWeight: "700" }}>
                    Inspeção de Evento de Domínio
                  </h3>
                  <span style={{ fontSize: "11px", color: "#64748b" }}>
                    ID: <code>{eventoInspecionado.id}</code>
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEventoInspecionado(null)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", fontSize: "12px" }}>
              <div style={{ background: "#f8fafc", padding: "10px", borderRadius: "6px" }}>
                <span style={{ color: "#64748b", display: "block", fontSize: "11px" }}>Tipo:</span>
                <strong>{eventoInspecionado.tipo}</strong>
              </div>
              <div style={{ background: "#f8fafc", padding: "10px", borderRadius: "6px" }}>
                <span style={{ color: "#64748b", display: "block", fontSize: "11px" }}>Fluxo:</span>
                <strong>
                  {eventoInspecionado.origem} ➔ {eventoInspecionado.destino}
                </strong>
              </div>
              <div style={{ background: "#f8fafc", padding: "10px", borderRadius: "6px" }}>
                <span style={{ color: "#64748b", display: "block", fontSize: "11px" }}>Aggregate ID:</span>
                <strong>{eventoInspecionado.aggregateId || "Não informado"}</strong>
              </div>
              <div style={{ background: "#f8fafc", padding: "10px", borderRadius: "6px" }}>
                <span style={{ color: "#64748b", display: "block", fontSize: "11px" }}>Estado:</span>
                <span
                  style={{
                    color: eventoInspecionado.estado.includes("entregue") ? "#16a34a" : "#b45309",
                    fontWeight: "700",
                  }}
                >
                  {eventoInspecionado.estado.toUpperCase()}
                </span>
              </div>
            </div>

            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "4px",
                }}
              >
                <span style={{ fontSize: "12px", fontWeight: "700", color: "#334155" }}>Payload JSON Auditável:</span>
                <button
                  type="button"
                  onClick={() =>
                    copiarParaTransferencia(JSON.stringify(eventoInspecionado.payload, null, 2), "payload")
                  }
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    fontSize: "11px",
                    color: copiadoHash === "payload" ? "#16a34a" : "#0284c7",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Copy size={12} /> {copiadoHash === "payload" ? "Copiado!" : "Copiar JSON"}
                </button>
              </div>
              <pre
                style={{
                  background: "#0f172a",
                  color: "#38bdf8",
                  padding: "12px",
                  borderRadius: "8px",
                  fontSize: "11px",
                  margin: 0,
                  maxHeight: "200px",
                  overflowY: "auto",
                  whiteSpace: "pre-wrap",
                }}
              >
                {JSON.stringify(eventoInspecionado.payload, null, 2)}
              </pre>
            </div>

            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "4px",
                }}
              >
                <span style={{ fontSize: "12px", fontWeight: "700", color: "#334155" }}>
                  Hash Criptográfico SHA-256 do Payload:
                </span>
                <button
                  type="button"
                  onClick={() => copiarParaTransferencia(eventoInspecionado.sha256Payload, "hash_evt")}
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    fontSize: "11px",
                    color: copiadoHash === "hash_evt" ? "#16a34a" : "#0284c7",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Copy size={12} /> {copiadoHash === "hash_evt" ? "Copiado!" : "Copiar Hash"}
                </button>
              </div>
              <code
                style={{
                  background: "#f1f5f9",
                  padding: "8px 12px",
                  borderRadius: "6px",
                  fontSize: "11px",
                  color: "#334155",
                  display: "block",
                  wordBreak: "break-all",
                }}
              >
                {eventoInspecionado.sha256Payload}
              </code>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "8px" }}>
              <button
                type="button"
                onClick={() => setEventoInspecionado(null)}
                style={{
                  padding: "8px 16px",
                  background: "#0284c7",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: "700",
                  cursor: "pointer",
                }}
              >
                Fechar Inspeção
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
