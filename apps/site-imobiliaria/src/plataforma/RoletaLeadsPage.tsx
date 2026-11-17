import { CheckCircle2, Clock, RotateCcw, Users, Zap } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { lerTokenPainel } from "../lib/api";
import { fetchPainel } from "../lib/fetch-painel";

interface Corretor {
  id: string;
  nome: string;
  creci: string;
  telefone: string;
  status: "online" | "em_visita" | "ocupado" | "pausa";
  especialidades: string[];
  leadsAtivos: number;
  leadsAtendidosHoje: number;
  tempoMedioPrimeiraRespostaSegundos: number;
  taxaConversaoVisitaPct: number;
}

interface Lead {
  id: string;
  clienteNome: string;
  clienteTelefone: string;
  origem: string;
  imovelInteresseCodigo?: string;
  bairroInteresse?: string;
  horarioRecebimento: string;
  corretorAtribuidoId?: string;
  corretorAtribuidoNome?: string;
  status: string;
  slaSegundosRestantes: number;
  primeiraRespostaEm?: string;
}

interface RegrasRoleta {
  tipoDistribuicao: "round_robin" | "menor_carga" | "especialidade";
  slaPrimeiraRespostaMinutos: number;
  autoTransbordoAtivo: boolean;
  notificarWhatsAppCorretor: boolean;
}

export function RoletaLeadsPage() {
  const [regras, setRegras] = useState<RegrasRoleta>({
    tipoDistribuicao: "round_robin",
    slaPrimeiraRespostaMinutos: 5,
    autoTransbordoAtivo: true,
    notificarWhatsAppCorretor: true,
  });
  const [corretores, setCorretores] = useState<Corretor[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [_carregando, setCarregando] = useState(true);
  const [mensagem, setMensagem] = useState("");
  const [novoLeadSimulado, _setNovoLeadSimulado] = useState({
    nome: "Danilo Becker",
    telefone: "+55 (65) 99912-3344",
    imovel: "CS1042",
    origem: "WhatsApp",
  });

  const carregarDados = useCallback(async () => {
    try {
      const res = await fetchPainel("/api/crm/roleta-leads");
      const data = await res.json();
      if (data.ok) {
        setRegras(data.regras);
        setCorretores(data.corretores || []);
        setLeads(data.leads || []);
      }
    } catch (err) {
      console.error("Erro ao carregar dados da roleta:", err);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  const alterarStatusCorretor = async (corretorId: string, status: Corretor["status"]) => {
    try {
      const res = await fetchPainel("/api/crm/roleta-leads/status-corretor", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}),
        },
        body: JSON.stringify({ corretorId, status }),
      });
      const data = await res.json();
      if (data.ok && data.corretor) {
        setCorretores((prev) => prev.map((c) => (c.id === corretorId ? data.corretor : c)));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const simularEntradaLead = async () => {
    try {
      const res = await fetchPainel("/api/crm/roleta-leads/distribuir", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}),
        },
        body: JSON.stringify({
          clienteNome: novoLeadSimulado.nome,
          clienteTelefone: novoLeadSimulado.telefone,
          origem: novoLeadSimulado.origem,
          imovelInteresse: novoLeadSimulado.imovel,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setLeads((prev) => [data.lead, ...prev]);
        setCorretores((prev) => prev.map((c) => (c.id === data.corretor.id ? data.corretor : c)));
        setMensagem(data.mensagem);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const _salvarConfiguracoes = async (novasRegras: Partial<RegrasRoleta>) => {
    try {
      const res = await fetchPainel("/api/crm/roleta-leads/configurar", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}),
        },
        body: JSON.stringify(novasRegras),
      });
      const data = await res.json();
      if (data.ok) {
        setRegras(data.regras);
        setMensagem("Regras da roleta atualizadas.");
      } else {
        setMensagem(data.erro ?? "Não foi possível concluir. Tente de novo ou fale com o administrador.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div style={{ padding: "24px", maxWidth: "1280px", margin: "0 auto", fontFamily: "sans-serif" }}>
      {/* Cabeçalho */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <div>
          <h1
            style={{
              fontSize: "24px",
              fontWeight: "bold",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              margin: 0,
              color: "#0f172a",
            }}
          >
            <RotateCcw style={{ color: "#2563eb" }} />
            Roleta Autônoma de Leads (Servidor em Tempo Real)
          </h1>
          <p style={{ color: "#64748b", margin: "4px 0 0 0", fontSize: "14px" }}>
            Distribuição inteligente com SLA rigoroso de 1ª resposta, rodízio dinâmico, menor carga e auto-transbordo.
          </p>
        </div>
        <button
          type="button"
          onClick={simularEntradaLead}
          style={{
            background: "#16a34a",
            color: "#ffffff",
            padding: "10px 16px",
            borderRadius: "8px",
            border: "none",
            fontWeight: "600",
            fontSize: "13px",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            cursor: "pointer",
          }}
        >
          <Zap size={16} /> Simular Chegada de Novo Lead
        </button>
      </div>

      {mensagem && (
        <div
          style={{
            background: "#ecfdf5",
            border: "1px solid #a7f3d0",
            color: "#065f46",
            padding: "12px 16px",
            borderRadius: "8px",
            marginBottom: "16px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <CheckCircle2 size={18} />
          <span>{mensagem}</span>
        </div>
      )}

      {/* Métricas e Regras Rápidas */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "16px", marginBottom: "24px" }}>
        <div style={{ background: "#ffffff", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", color: "#64748b", fontWeight: "500" }}>Modo de Distribuição Ativo</div>
          <div style={{ fontSize: "16px", fontWeight: "bold", color: "#2563eb", marginTop: "4px" }}>
            {regras.tipoDistribuicao === "round_robin" ? "Rodízio Circular (Round-Robin)" : "Menor Carga de Trabalho"}
          </div>
          <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: "4px" }}>Equalização contínua</div>
        </div>

        <div style={{ background: "#ffffff", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", color: "#64748b", fontWeight: "500" }}>SLA de 1ª Resposta</div>
          <div style={{ fontSize: "16px", fontWeight: "bold", color: "#16a34a", marginTop: "4px" }}>
            {regras.slaPrimeiraRespostaMinutos} Minutos
          </div>
          <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: "4px" }}>Temporizador por lead</div>
        </div>

        <div style={{ background: "#ffffff", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", color: "#64748b", fontWeight: "500" }}>Auto-Transbordo (Failover)</div>
          <div style={{ fontSize: "16px", fontWeight: "bold", color: "#0284c7", marginTop: "4px" }}>
            {regras.autoTransbordoAtivo ? "Ativado (Automático)" : "Desativado"}
          </div>
          <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: "4px" }}>Repassa lead se expirar SLA</div>
        </div>

        <div style={{ background: "#ffffff", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", color: "#64748b", fontWeight: "500" }}>Tempo Médio da Equipe</div>
          <div style={{ fontSize: "16px", fontWeight: "bold", color: "#0f172a", marginTop: "4px" }}>2 min 28 seg</div>
          <div style={{ fontSize: "11px", color: "#16a34a", marginTop: "4px" }}>✓ 98.4% dentro da meta</div>
        </div>
      </div>

      {/* Grid Principal */}
      <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: "20px" }}>
        {/* Painel de Corretores */}
        <div style={{ background: "#ffffff", borderRadius: "10px", border: "1px solid #e2e8f0", padding: "20px" }}>
          <h2
            style={{
              fontSize: "16px",
              fontWeight: "600",
              marginBottom: "16px",
              color: "#1e293b",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Users size={18} style={{ color: "#2563eb" }} />
            Corretores na Fila da Roleta
          </h2>

          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {corretores.map((c) => (
              <div
                key={c.id}
                style={{ border: "1px solid #e2e8f0", borderRadius: "8px", padding: "14px", background: "#f8fafc" }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "8px",
                  }}
                >
                  <div>
                    <span style={{ fontWeight: "bold", fontSize: "15px", color: "#0f172a" }}>{c.nome}</span>
                    <span style={{ fontSize: "12px", color: "#64748b", marginLeft: "8px" }}>({c.creci})</span>
                  </div>

                  {/* Seletor de Status */}
                  <select
                    value={c.status}
                    onChange={(e) => alterarStatusCorretor(c.id, e.target.value as Corretor["status"])}
                    style={{
                      padding: "4px 8px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: "600",
                      border: "1px solid #cbd5e1",
                      background: c.status === "online" ? "#dcfce7" : c.status === "em_visita" ? "#e0f2fe" : "#fef3c7",
                      color: c.status === "online" ? "#166534" : c.status === "em_visita" ? "#0369a1" : "#92400e",
                      cursor: "pointer",
                    }}
                  >
                    <option value="online">🟢 Online (Recebendo)</option>
                    <option value="em_visita">🔵 Em Visita Presencial</option>
                    <option value="ocupado">🟠 Ocupado</option>
                    <option value="pausa">⚪ Pausa / Folga</option>
                  </select>
                </div>

                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "10px" }}>
                  {c.especialidades.map((esp) => (
                    <span
                      key={esp}
                      style={{
                        background: "#e2e8f0",
                        color: "#334155",
                        fontSize: "10px",
                        padding: "2px 6px",
                        borderRadius: "4px",
                      }}
                    >
                      {esp}
                    </span>
                  ))}
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(4, 1fr)",
                    gap: "8px",
                    fontSize: "11px",
                    color: "#64748b",
                    borderTop: "1px solid #e2e8f0",
                    paddingTop: "8px",
                  }}
                >
                  <div>
                    Leads Ativos: <strong>{c.leadsAtivos}</strong>
                  </div>
                  <div>
                    Atendidos Hoje: <strong>{c.leadsAtendidosHoje}</strong>
                  </div>
                  <div>
                    Tempo 1ª Resp:{" "}
                    <strong>
                      {Math.round(c.tempoMedioPrimeiraRespostaSegundos / 60)}m{" "}
                      {c.tempoMedioPrimeiraRespostaSegundos % 60}s
                    </strong>
                  </div>
                  <div>
                    Conversão: <strong>{c.taxaConversaoVisitaPct}%</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Fila de Leads Recentes */}
        <div style={{ background: "#ffffff", borderRadius: "10px", border: "1px solid #e2e8f0", padding: "20px" }}>
          <h2
            style={{
              fontSize: "16px",
              fontWeight: "600",
              marginBottom: "16px",
              color: "#1e293b",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Clock size={18} style={{ color: "#16a34a" }} />
            Leads em Atendimento (Fila Ativa)
          </h2>

          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {leads.map((l) => (
              <div
                key={l.id}
                style={{ border: "1px solid #e2e8f0", borderRadius: "8px", padding: "12px", background: "#ffffff" }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "4px",
                  }}
                >
                  <span style={{ fontWeight: "600", fontSize: "13px", color: "#0f172a" }}>{l.clienteNome}</span>
                  <span
                    style={{
                      fontSize: "11px",
                      background: "#eff6ff",
                      color: "#1d4ed8",
                      padding: "2px 6px",
                      borderRadius: "4px",
                      fontWeight: "500",
                    }}
                  >
                    {l.origem}
                  </span>
                </div>

                <div style={{ fontSize: "11px", color: "#64748b", marginBottom: "6px" }}>
                  Tel: {l.clienteTelefone} {l.imovelInteresseCodigo && `• Ref: ${l.imovelInteresseCodigo}`}
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    background: "#f8fafc",
                    padding: "6px 8px",
                    borderRadius: "6px",
                    fontSize: "11px",
                  }}
                >
                  <div>
                    Corretor: <strong>{l.corretorAtribuidoNome || "Aguardando"}</strong>
                  </div>
                  <div style={{ color: "#16a34a", fontWeight: "bold" }}>
                    {l.primeiraRespostaEm
                      ? `✓ ${l.primeiraRespostaEm}`
                      : `⏱ SLA: ${Math.floor(l.slaSegundosRestantes / 60)}m ${l.slaSegundosRestantes % 60}s`}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
export default RoletaLeadsPage;
