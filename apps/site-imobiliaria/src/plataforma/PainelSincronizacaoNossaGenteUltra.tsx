import { CheckCircle2, History, RefreshCw, Send, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { api, mensagemErro } from "../lib/api";

export default function PainelSincronizacaoNossaGenteUltra() {
  type EventoSincronizacao = Awaited<
    ReturnType<typeof api.construtora.compras.listarEventosSincronizacao.query>
  >[number];
  type MetricasSincronizacao = Awaited<ReturnType<typeof api.construtora.compras.metricasSincronizacao.query>>;
  type ReciboDisparo = Awaited<ReturnType<typeof api.construtora.compras.despacharEventoSincronizacao.mutate>>;

  const [eventos, setEventos] = useState<EventoSincronizacao[]>([]);
  const [metricas, setMetricas] = useState<MetricasSincronizacao | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [erroConsulta, setErroConsulta] = useState(false);

  // Formulário de Disparo Manual de Evento Interno
  const [tipoEvento, setTipoEvento] = useState<string>("ultra.estoque.transferencia_solicitada");
  const [origemEvento, setOrigemEvento] = useState<"nossacasa_construtora" | "nossagente_rh" | "ultra_operacoes">(
    "nossacasa_construtora",
  );
  const [destinoEvento, setDestinoEvento] = useState<
    "nossacasa_construtora" | "nossagente_rh" | "ultra_operacoes" | "todos"
  >("ultra_operacoes");
  const [aggregateId, setAggregateId] = useState<string>("MAT-CIM-TGA-01");
  const [disparando, setDisparando] = useState(false);
  const [reciboDisparo, setReciboDisparo] = useState<ReciboDisparo | null>(null);

  async function carregarDados() {
    setCarregando(true);
    setErroConsulta(false);

    try {
      const [lista, met] = await Promise.all([
        api.construtora.compras.listarEventosSincronizacao.query({ limite: 30 }),
        api.construtora.compras.metricasSincronizacao.query(),
      ]);
      setEventos(lista);
      setMetricas(met);
    } catch {
      setEventos([]);
      setMetricas(null);
      setErroConsulta(true);
    } finally {
      setCarregando(false);
    }
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: busca inicial
  useEffect(() => {
    carregarDados();
  }, []);

  async function despacharEventoInterno() {
    setDisparando(true);
    setReciboDisparo(null);
    try {
      const payloadPadrao = {
        aggregateId,
        disparadoPor: "Diretoria de Engenharia Casa Nova",
        municipio: "Tangará da Serra",
        timestamp: new Date().toISOString(),
        dadosOperacao: {
          motivo: "Sincronização por evento interno com prioridade de barramento",
          prioridade: "alta",
          homologado: true,
        },
      };

      const res = await api.construtora.compras.despacharEventoSincronizacao.mutate({
        tipo: tipoEvento,
        origem: origemEvento,
        destino: destinoEvento,
        aggregateId,
        payload: payloadPadrao,
      });

      setReciboDisparo(res);
      carregarDados();
    } catch (e) {
      alert(`Falha ao despachar evento: ${mensagemErro(e)}`);
    } finally {
      setDisparando(false);
    }
  }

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
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                background: "#e0f2fe",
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
            <span style={{ fontSize: "12px", color: "#64748b" }}>
              Diretriz Arquitetural: Nossa Gente ⇄ Ultra ⇄ Construtora
            </span>
          </div>
          <h2 style={{ margin: "0 0 4px", fontSize: "19px", color: "#0f172a", fontWeight: "700" }}>
            Central de Sincronização e Barramento de Eventos Internos
          </h2>
          <p style={{ margin: 0, fontSize: "13px", color: "#475569" }}>
            Arquitetura orientada a eventos para integração nativa, idempotente e desacoplada entre a equipe técnica
            (Nossa Gente RH), o suprimento/almoxarifado corporativo (Ultra Operações) e os canteiros de obra (Casa
            Nova).
          </p>
        </div>

        <button
          type="button"
          onClick={carregarDados}
          disabled={carregando}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            background: "#f1f5f9",
            color: "#334155",
            border: "1px solid #cbd5e1",
            padding: "8px 14px",
            borderRadius: "8px",
            fontSize: "12px",
            fontWeight: "700",
            cursor: "pointer",
          }}
        >
          <RefreshCw size={14} className={carregando ? "girando" : ""} /> Atualizar Eventos
        </button>
      </div>

      {erroConsulta && <p role="alert">Não foi possível consultar os eventos de sincronização.</p>}
      {metricas && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "12px",
          }}
        >
          <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
            <div style={{ fontSize: "11px", color: "#64748b", fontWeight: "700", textTransform: "uppercase" }}>
              Total de Eventos Internos
            </div>
            <strong style={{ fontSize: "24px", color: "#0f172a", display: "block", marginTop: "4px" }}>
              {metricas.totalEventos}
            </strong>
            <small style={{ color: "#16a34a", fontWeight: "600", fontSize: "11px" }}>
              {metricas.entregues} entregues
            </small>
          </div>

          <div style={{ background: "#f0fdf4", padding: "14px", borderRadius: "10px", border: "1px solid #bbf7d0" }}>
            <div style={{ fontSize: "11px", color: "#166534", fontWeight: "700", textTransform: "uppercase" }}>
              Taxa de entrega registrada
            </div>
            <strong style={{ fontSize: "24px", color: "#15803d", display: "block", marginTop: "4px" }}>
              {metricas.totalEventos ? `${metricas.taxaSucessoPercentual}%` : "Sem eventos"}
            </strong>
            <small style={{ color: "#166534", fontSize: "11px" }}>
              {metricas.falhas} falhas · {metricas.pendentes} pendentes
            </small>
          </div>

          <div style={{ background: "#eff6ff", padding: "14px", borderRadius: "10px", border: "1px solid #bfdbfe" }}>
            <div style={{ fontSize: "11px", color: "#1e40af", fontWeight: "700", textTransform: "uppercase" }}>
              Latência Média de Entrega
            </div>
            <strong style={{ fontSize: "24px", color: "#1d4ed8", display: "block", marginTop: "4px" }}>
              {metricas.entregues ? `${metricas.latenciaMediaMs} ms` : "Sem entregas"}
            </strong>
            <small style={{ color: "#1e40af", fontSize: "11px" }}>Despacho em memória / Postgres outbox</small>
          </div>
        </div>
      )}

      {/* Disparador de Teste de Evento Interno */}
      <div
        style={{
          background: "#f0f9ff",
          border: "1px solid #bae6fd",
          borderRadius: "10px",
          padding: "16px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "12px" }}>
          <Send size={16} color="#0284c7" />
          <h3 style={{ margin: 0, fontSize: "15px", color: "#0369a1", fontWeight: "700" }}>
            Disparar Evento Interno de Homologação (Nossa Gente ⇄ Ultra ⇄ Construtora)
          </h3>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "10px" }}>
          <div>
            <span
              style={{ fontSize: "11px", fontWeight: "700", color: "#0369a1", display: "block", marginBottom: "4px" }}
            >
              Tipo de Evento:
            </span>
            <select
              value={tipoEvento}
              onChange={(e) => setTipoEvento(e.target.value)}
              style={{
                width: "100%",
                padding: "7px 10px",
                borderRadius: "6px",
                border: "1px solid #bae6fd",
                background: "white",
                fontSize: "12px",
              }}
            >
              <option value="ultra.estoque.transferencia_solicitada">ultra.estoque.transferencia_solicitada</option>
              <option value="ultra.canteiro.conferencia_concluida">ultra.canteiro.conferencia_concluida</option>
              <option value="ultra.operacoes.despacho_iniciado">ultra.operacoes.despacho_iniciado</option>
              <option value="nossagente.colaborador.identificado">nossagente.colaborador.identificado</option>
              <option value="nossagente.gestor.aprovacao_solicitada">nossagente.gestor.aprovacao_solicitada</option>
              <option value="nossagente.gestor.aprovacao_concluida">nossagente.gestor.aprovacao_concluida</option>
            </select>
          </div>

          <div>
            <span
              style={{ fontSize: "11px", fontWeight: "700", color: "#0369a1", display: "block", marginBottom: "4px" }}
            >
              Origem do Evento:
            </span>
            <select
              value={origemEvento}
              onChange={(e) =>
                setOrigemEvento(e.target.value as "nossacasa_construtora" | "nossagente_rh" | "ultra_operacoes")
              }
              style={{
                width: "100%",
                padding: "7px 10px",
                borderRadius: "6px",
                border: "1px solid #bae6fd",
                background: "white",
                fontSize: "12px",
              }}
            >
              <option value="nossacasa_construtora">Casa Nova (Construtora)</option>
              <option value="nossagente_rh">Nossa Gente (RH / Colaboradores)</option>
              <option value="ultra_operacoes">Ultra (Almoxarifado & Operações)</option>
            </select>
          </div>

          <div>
            <span
              style={{ fontSize: "11px", fontWeight: "700", color: "#0369a1", display: "block", marginBottom: "4px" }}
            >
              Destino do Evento:
            </span>
            <select
              value={destinoEvento}
              onChange={(e) =>
                setDestinoEvento(
                  e.target.value as "nossacasa_construtora" | "nossagente_rh" | "ultra_operacoes" | "todos",
                )
              }
              style={{
                width: "100%",
                padding: "7px 10px",
                borderRadius: "6px",
                border: "1px solid #bae6fd",
                background: "white",
                fontSize: "12px",
              }}
            >
              <option value="ultra_operacoes">Ultra (Almoxarifado & Operações)</option>
              <option value="nossagente_rh">Nossa Gente (RH / Colaboradores)</option>
              <option value="nossacasa_construtora">Casa Nova (Construtora)</option>
              <option value="todos">Todos os Sistemas do Grupo</option>
            </select>
          </div>

          <div>
            <span
              style={{ fontSize: "11px", fontWeight: "700", color: "#0369a1", display: "block", marginBottom: "4px" }}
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
                border: "1px solid #bae6fd",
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
            onClick={despacharEventoInterno}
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
            <Zap size={14} /> {disparando ? "Despachando evento…" : "Despachar Evento Interno com Recibo"}
          </button>
        </div>

        {reciboDisparo && (
          <div
            style={{
              marginTop: "12px",
              background: "#f0fdf4",
              border: "1px solid #86efac",
              borderRadius: "8px",
              padding: "12px",
              fontSize: "12px",
              color: "#14532d",
              fontFamily: "monospace",
              lineHeight: "1.5",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                color: "#166534",
                fontWeight: "800",
                marginBottom: "4px",
              }}
            >
              <CheckCircle2 size={16} /> Recibo Oficial de Entrega do Evento Interno
            </div>
            <strong>Protocolo:</strong> {reciboDisparo.id}
            <br />
            <strong>Tipo:</strong> {reciboDisparo.tipo} · <strong>Origem:</strong> {reciboDisparo.origem} ➔{" "}
            <strong>Destino:</strong> {reciboDisparo.destino}
            <br />
            <strong>Hash SHA-256:</strong> {reciboDisparo.sha256Payload}
            <br />
            <strong>Tempo de Execução:</strong> {reciboDisparo.tempoExecucaoMs} ms · <strong>Estado:</strong>{" "}
            {reciboDisparo.estado.toUpperCase()}
          </div>
        )}
      </div>

      {/* Lista Cronológica de Eventos Auditados */}
      <div>
        <h3
          style={{
            margin: "0 0 10px",
            fontSize: "16px",
            color: "#0f172a",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <History size={16} color="#64748b" /> Histórico Recente de Eventos de Integração Interna
        </h3>

        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {eventos.map((evt) => (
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
              <div style={{ minWidth: 0, overflowWrap: "anywhere" }}>
                <div
                  style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px", marginBottom: "4px" }}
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
                      background: "#dcfce7",
                      color: "#166534",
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
                  ID: {evt.id} · Ref: {evt.aggregateId || "—"} · Hash: {evt.sha256Payload?.slice(0, 20)}…
                </div>
              </div>

              <div style={{ textAlign: "right", fontSize: "11px", color: "#64748b" }}>
                <div>{new Date(evt.criadoEm).toLocaleTimeString("pt-BR")}</div>
                <div style={{ color: "#16a34a", fontWeight: "600" }}>{evt.tempoExecucaoMs || 1} ms</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
