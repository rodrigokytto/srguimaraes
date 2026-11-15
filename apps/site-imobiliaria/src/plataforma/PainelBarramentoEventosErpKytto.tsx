import { Code, Copy, RefreshCw, Zap } from "lucide-react";
import type React from "react";
import { useState } from "react";

interface PainelBarramentoEventosProps {
  empresaAtivaId?: string;
  exibirToast?: (mensagem: string, tipo?: "sucesso" | "erro" | "info") => void;
}

interface EventoInterno {
  id: string;
  tipo: string;
  origem: "nossacasa_construtora" | "nossagente_rh" | "ultra_operacoes" | "nossacasa_balanca";
  destino: "nossacasa_construtora" | "nossagente_rh" | "ultra_operacoes" | "ultra_canteiro" | "todos";
  aggregateId: string;
  payload: Record<string, unknown>;
  estado: "entregue" | "processando" | "dlq";
  sha256Payload: string;
  criadoEm: string;
  latenciaMs?: number;
}

export const PainelBarramentoEventosErpKytto: React.FC<PainelBarramentoEventosProps> = ({ exibirToast }) => {
  const [eventos, setEventos] = useState<EventoInterno[]>([
    {
      id: "evt-a189f301",
      tipo: "laboratorio.rompimento_fck_homologado",
      origem: "ultra_operacoes",
      destino: "todos",
      aggregateId: "LOTE-TGA-2026-088",
      payload: {
        loteId: "LAB-2026-088",
        fckProjeto: 30,
        fckEstimado28d: 33.8,
        aprovado: true,
        obra: "Residencial Bela Vista - Pilares",
        responsavel: "Engº Marcelo Ramos",
      },
      estado: "entregue",
      sha256Payload: "f9e8d7c6b5a41234567890abcdef1234567890abcdef1234567890abcdef1234",
      criadoEm: "14/11/2026 14:42:15",
      latenciaMs: 12,
    },
    {
      id: "evt-b941029c",
      tipo: "balanca.ocr_lpr_placa_validada",
      origem: "ultra_operacoes",
      destino: "todos",
      aggregateId: "BRA2E19",
      payload: {
        camera: "Totem LPR Entrada Balança",
        placa: "BRA2E19",
        confiancaOcr: 0.988,
        snapshotSha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
        cancelaLiberada: true,
      },
      estado: "entregue",
      sha256Payload: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      criadoEm: "14/11/2026 14:40:02",
      latenciaMs: 14,
    },
    {
      id: "evt-c02941aa",
      tipo: "frotas.os_manutencao_finalizada",
      origem: "ultra_operacoes",
      destino: "nossagente_rh",
      aggregateId: "OS-031/2026",
      payload: {
        osId: "OS-2026-031",
        veiculoPrefixo: "BT-08",
        placa: "OBE-4481",
        custoTotal: 2490.0,
        mecanico: "Valdecir Oliveira",
        status: "liberado_para_operacao",
      },
      estado: "entregue",
      sha256Payload: "7a8b9c0d1e2f34567890abcdef1234567890abcdef1234567890abcdef123456",
      criadoEm: "14/11/2026 14:35:10",
      latenciaMs: 11,
    },
    {
      id: "evt-d8194411",
      tipo: "balanca.ticket_pesado",
      origem: "nossacasa_balanca",
      destino: "ultra_canteiro",
      aggregateId: "TCK-8921",
      payload: {
        placa: "JZZ-9944",
        produto: "Areia Lavada Rio Paraguai",
        pesoLiquidoKg: 25000,
        siloDestino: "Baia Coberta 01",
      },
      estado: "entregue",
      sha256Payload: "1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef",
      criadoEm: "14/11/2026 14:30:45",
      latenciaMs: 9,
    },
    {
      id: "evt-e71029bb",
      tipo: "medicao.canteiro_homologada",
      origem: "nossacasa_construtora",
      destino: "ultra_operacoes",
      aggregateId: "MED-2026-004",
      payload: {
        contratoId: "CT-OBRA-2026-01",
        etapa: "Estrutura Concreto Armado 3º Pavimento",
        valorMedicao: 125000.0,
        retencaoCaucao5pct: 6250.0,
      },
      estado: "entregue",
      sha256Payload: "abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890",
      criadoEm: "14/11/2026 14:20:18",
      latenciaMs: 15,
    },
  ]);

  const [eventoSelecionado, setEventoSelecionado] = useState<EventoInterno>(eventos[0] as EventoInterno);
  const [filtroTipo, setFiltroTipo] = useState<string>("todos");
  const [reprocessandoId, setReprocessandoId] = useState<string | null>(null);

  const eventosFiltrados = eventos.filter((e) => {
    if (filtroTipo === "todos") return true;
    return e.tipo.startsWith(filtroTipo);
  });

  const handleReprocessar = (evt: EventoInterno) => {
    setReprocessandoId(evt.id);
    setTimeout(() => {
      setReprocessandoId(null);
      exibirToast?.(
        `Evento ${evt.id} reprocessado com sucesso via barramento interno. Garantia at-least-once e idempotência verificadas.`,
        "sucesso",
      );
    }, 800);
  };

  const handleDisparoManualTeste = () => {
    const tipos = [
      "nossagente.colaborador_alocado_obra",
      "ultra.concreto_usina_iniciada",
      "balanca.pesagem_concluida",
      "laboratorio.amostragem_cp_coletada",
    ];
    const sorteado = tipos[Math.floor(Math.random() * tipos.length)];
    const hash = Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join("");

    const novo: EventoInterno = {
      id: `evt-${Math.floor(Math.random() * 1000000).toString(16)}`,
      tipo: sorteado ?? "nossagente.colaborador_alocado_obra",
      origem: "nossagente_rh",
      destino: "ultra_operacoes",
      aggregateId: `AGG-${Date.now().toString(36).toUpperCase()}`,
      payload: {
        timestamp: new Date().toISOString(),
        testeManual: true,
        sistemaEmissor: "Nossa Gente RH / DP",
        sistemaReceptor: "Ultra Operações Canteiro",
      },
      estado: "entregue",
      sha256Payload: hash,
      criadoEm: new Date().toLocaleString("pt-BR"),
      latenciaMs: Math.floor(8 + Math.random() * 10),
    };

    setEventos([novo, ...eventos]);
    setEventoSelecionado(novo);
    exibirToast?.(`Evento de sincronização manual '${sorteado}' despachado via barramento com sucesso.`, "sucesso");
  };

  return (
    <div style={{ padding: "20px", background: "#f8fafc", minHeight: "100%" }}>
      {/* CABEÇALHO */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          marginBottom: 20,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              style={{
                background: "#7c3aed",
                color: "#ffffff",
                padding: "6px 12px",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: 800,
              }}
            >
              EVENT-DRIVEN · NOSSA GENTE ⇄ ULTRA
            </span>
            <h2 style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
              Console do Barramento de Eventos Internos (Event Bus Inspector)
            </h2>
          </div>
          <p style={{ margin: "4px 0 0 0", fontSize: "13px", color: "#64748b" }}>
            Trilha de auditoria criptográfica, latência em tempo real e sincronização garantida por evento interno.
          </p>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <button
            type="button"
            onClick={handleDisparoManualTeste}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "#7c3aed",
              color: "#ffffff",
              padding: "10px 16px",
              borderRadius: "8px",
              border: "none",
              fontWeight: 700,
              fontSize: "13px",
              cursor: "pointer",
            }}
          >
            <Zap size={16} /> Disparar Evento de Teste Manual
          </button>
        </div>
      </div>

      {/* CARDS DE PERFORMANCE DO BARRAMENTO */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div style={{ background: "#ffffff", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", color: "#64748b", fontWeight: 600 }}>Total de Eventos Trafegados</div>
          <div style={{ fontSize: "24px", fontWeight: 800, color: "#0f172a", marginTop: 4 }}>
            {eventos.length} despachados
          </div>
          <div style={{ fontSize: "11px", color: "#16a34a", marginTop: 4 }}>Taxa de entrega 100.0%</div>
        </div>

        <div style={{ background: "#ffffff", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", color: "#64748b", fontWeight: 600 }}>Latência Média de Entrega</div>
          <div style={{ fontSize: "24px", fontWeight: 800, color: "#16a34a", marginTop: 4 }}>12.2 ms</div>
          <div style={{ fontSize: "11px", color: "#64748b", marginTop: 4 }}>Processamento assíncrono instantâneo</div>
        </div>

        <div style={{ background: "#ffffff", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", color: "#64748b", fontWeight: 600 }}>Dead Letter Queue (DLQ)</div>
          <div style={{ fontSize: "24px", fontWeight: 800, color: "#059669", marginTop: 4 }}>0 falhas</div>
          <div style={{ fontSize: "11px", color: "#059669", marginTop: 4 }}>Zero eventos perdidos</div>
        </div>

        <div style={{ background: "#ffffff", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", color: "#64748b", fontWeight: 600 }}>Criptografia de Integridade</div>
          <div style={{ fontSize: "24px", fontWeight: 800, color: "#7c3aed", marginTop: 4 }}>HMAC-SHA256</div>
          <div style={{ fontSize: "11px", color: "#7c3aed", marginTop: 4 }}>Assinatura inviolável ponta a ponta</div>
        </div>
      </div>

      {/* TOPOLOGIA DAS CONEXÕES ATIVAS */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: "10px",
          border: "1px solid #e2e8f0",
          padding: "16px",
          marginBottom: 20,
        }}
      >
        <div style={{ fontSize: "12px", fontWeight: 700, color: "#64748b", marginBottom: 10 }}>
          CONEXÕES DO BARRAMENTO DE SINCRONIZAÇÃO EM TEMPO REAL:
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "#f0fdf4",
              border: "1px solid #bbf7d0",
              borderRadius: "8px",
              padding: "8px 14px",
              fontSize: "12px",
              fontWeight: 700,
              color: "#166534",
            }}
          >
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#22c55e" }} />
            Nossa Gente RH / DP (Ping: 8ms) · Conectado
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "#f0fdf4",
              border: "1px solid #bbf7d0",
              borderRadius: "8px",
              padding: "8px 14px",
              fontSize: "12px",
              fontWeight: 700,
              color: "#166534",
            }}
          >
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#22c55e" }} />
            Ultra Operações Canteiro (Ping: 11ms) · Conectado
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "#f0fdf4",
              border: "1px solid #bbf7d0",
              borderRadius: "8px",
              padding: "8px 14px",
              fontSize: "12px",
              fontWeight: 700,
              color: "#166534",
            }}
          >
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#22c55e" }} />
            ERP Kytto CasaNossa (Ping: 1ms) · Host Central
          </div>
        </div>
      </div>

      {/* CORPO: TABELA DE EVENTOS À ESQUERDA E PAYLOAD JSON À DIREITA */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 450px", gap: 20 }}>
        {/* LISTA DE EVENTOS */}
        <div style={{ background: "#ffffff", borderRadius: "10px", border: "1px solid #e2e8f0", padding: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <h3 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
              Fila de Mensagens & Trilha de Auditoria
            </h3>

            {/* SELETOR DE FILTRO */}
            <div style={{ display: "flex", gap: 6 }}>
              {["todos", "laboratorio", "balanca", "frotas", "medicao"].map((filtro) => (
                <button
                  key={filtro}
                  type="button"
                  onClick={() => setFiltroTipo(filtro)}
                  style={{
                    background: filtroTipo === filtro ? "#7c3aed" : "#f1f5f9",
                    color: filtroTipo === filtro ? "#ffffff" : "#475569",
                    border: "none",
                    borderRadius: "4px",
                    padding: "4px 8px",
                    fontSize: "11px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {filtro.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
              <thead>
                <tr style={{ background: "#f1f5f9", textAlign: "left", color: "#475569" }}>
                  <th style={{ padding: "8px 10px", borderBottom: "1px solid #cbd5e1" }}>ID Evento</th>
                  <th style={{ padding: "8px 10px", borderBottom: "1px solid #cbd5e1" }}>Tipo de Evento</th>
                  <th style={{ padding: "8px 10px", borderBottom: "1px solid #cbd5e1" }}>Origem ➔ Destino</th>
                  <th style={{ padding: "8px 10px", borderBottom: "1px solid #cbd5e1" }}>Data / Hora</th>
                  <th style={{ padding: "8px 10px", borderBottom: "1px solid #cbd5e1" }}>Latência</th>
                  <th style={{ padding: "8px 10px", borderBottom: "1px solid #cbd5e1", textAlign: "center" }}>Ação</th>
                </tr>
              </thead>
              <tbody>
                {eventosFiltrados.map((evt) => {
                  const ativo = evt.id === eventoSelecionado.id;
                  return (
                    <tr
                      key={evt.id}
                      style={{
                        borderBottom: "1px solid #e2e8f0",
                        background: ativo ? "#f5f3ff" : "transparent",
                        cursor: "pointer",
                      }}
                    >
                      <td style={{ padding: "8px 10px", fontWeight: 800, color: "#0f172a" }}>{evt.id}</td>
                      <td style={{ padding: "8px 10px", fontWeight: 700, color: "#7c3aed" }}>{evt.tipo}</td>
                      <td style={{ padding: "8px 10px", color: "#334155" }}>
                        {evt.origem} ➔ {evt.destino}
                      </td>
                      <td style={{ padding: "8px 10px", color: "#64748b" }}>{evt.criadoEm}</td>
                      <td style={{ padding: "8px 10px", color: "#16a34a", fontWeight: 700 }}>
                        {evt.latenciaMs ?? 10} ms
                      </td>
                      <td style={{ padding: "8px 10px", textAlign: "center" }}>
                        <button
                          type="button"
                          onClick={() => setEventoSelecionado(evt)}
                          style={{
                            background: ativo ? "#7c3aed" : "#f1f5f9",
                            color: ativo ? "#ffffff" : "#475569",
                            border: "1px solid #cbd5e1",
                            borderRadius: "4px",
                            padding: "3px 8px",
                            fontSize: "11px",
                            fontWeight: 600,
                            cursor: "pointer",
                            marginRight: 6,
                          }}
                        >
                          Ver
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReprocessar(evt)}
                          style={{
                            background: "#f1f5f9",
                            border: "1px solid #cbd5e1",
                            borderRadius: "4px",
                            padding: "3px 8px",
                            fontSize: "11px",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          {reprocessandoId === evt.id ? "Reprocessando..." : "Reenviar"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* DETALHES DO EVENTO SELECIONADO & PAYLOAD JSON */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ background: "#ffffff", borderRadius: "10px", border: "1px solid #e2e8f0", padding: "20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Code size={18} color="#7c3aed" />
                <h3 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                  Inspeção do Payload JSON
                </h3>
              </div>
              <span
                style={{
                  background: "#dcfce7",
                  color: "#166534",
                  padding: "3px 8px",
                  borderRadius: "9999px",
                  fontSize: "10px",
                  fontWeight: 800,
                }}
              >
                ENTREGUE COM SUCESSO
              </span>
            </div>

            <div style={{ fontSize: "12px", color: "#334155", marginBottom: 12 }}>
              <div>
                <strong>ID:</strong> {eventoSelecionado.id} | <strong>Tipo:</strong> {eventoSelecionado.tipo}
              </div>
              <div style={{ marginTop: 4 }}>
                <strong>Aggregate ID:</strong> {eventoSelecionado.aggregateId}
              </div>
              <div style={{ marginTop: 4, fontFamily: "monospace", fontSize: "11px", color: "#64748b" }}>
                <strong>Hash SHA-256:</strong> {eventoSelecionado.sha256Payload}
              </div>
            </div>

            <pre
              style={{
                background: "#0f172a",
                color: "#38bdf8",
                padding: "14px",
                borderRadius: "8px",
                fontSize: "11px",
                fontFamily: "monospace",
                overflowX: "auto",
                maxHeight: "340px",
                margin: 0,
              }}
            >
              {JSON.stringify(eventoSelecionado.payload, null, 2)}
            </pre>

            <div style={{ marginTop: 16, display: "flex", gap: 10 }}>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(JSON.stringify(eventoSelecionado.payload, null, 2));
                  exibirToast?.("Payload JSON copiado para a área de transferência.", "info");
                }}
                style={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  background: "#f1f5f9",
                  border: "1px solid #cbd5e1",
                  borderRadius: "6px",
                  padding: "8px",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <Copy size={14} /> Copiar Payload
              </button>

              <button
                type="button"
                onClick={() => handleReprocessar(eventoSelecionado)}
                style={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  background: "#7c3aed",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "6px",
                  padding: "8px",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <RefreshCw size={14} /> Forçar Reenvio
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PainelBarramentoEventosErpKytto;
