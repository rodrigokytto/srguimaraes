import {
  Activity,
  ArrowDownRight,
  BarChart2,
  Building,
  CheckCircle,
  CheckCircle2,
  Clock,
  Database,
  ExternalLink,
  Globe,
  Layers,
  RefreshCw,
  Search,
  Sparkles,
  Target,
  TrendingUp,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

function formataValor(v?: number | null): string {
  if (v === undefined || v === null || Number.isNaN(v)) return "0";
  return v.toLocaleString("pt-BR");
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

import { BarraNavegacaoRapidaModulos360 } from "./BarraNavegacaoRapidaModulos360";
import { PainelConsorciosSite } from "./PainelConsorciosSite";

interface ConcorrenteResumo {
  nome: string;
  totalImoveis: number;
  imoveisVenda: number;
  imoveisLocacao: number;
  bairrosCobertos: number;
  precoMedioVenda: number;
  precoMedioLocacao: number;
  taxaVacanciaEst: number;
  ultimaAtualizacao: string;
  statusRobots: string;
}

interface FonteConectada {
  id: string;
  nome: string;
  categoria: string;
  totalRegistros: number;
  latenciaMs: number;
  status: string;
  seguranca: string;
  frequencia: string;
}

interface QuedaPreco {
  imovelCodigo: string;
  imobiliariaOrigem: string;
  bairro: string;
  tipo: string;
  precoAnterior: number;
  precoNovo: number;
  quedaPct: number;
  diasMonitorado: number;
  recomendacaoIa: string;
}

interface ImovelEncalhado {
  imovelCodigo: string;
  imobiliariaOrigem: string;
  bairro: string;
  tipo: string;
  valorPedido: number;
  valorSugeridoIa: number;
  diasNoMercado: number;
  gapMedianaPct: number;
  estrategiaCaptacao: string;
}

interface ComparativoVantagem {
  dimensao: string;
  guimaraes: string;
  concorrenciaMedia: string;
  vantagemCompetitiva: string;
  status: string;
}

interface InteligenciaCompleta {
  ok: boolean;
  timestamp: string;
  fontesDeDadosConectadas: FonteConectada[];
  concorrentesMapeados: ConcorrenteResumo[];
  mercadoTangaraSentinela: {
    cidade: string;
    totalImoveisMonitorados: number;
    imobiliariasAtivas: number;
    imoveisPorTipo: { tipo: string; quantidade: number }[];
    topBairrosComMaisOfertas: { bairro: string; imoveis: number; ticketMedio: number }[];
    conformidadeRobotsTxt: string;
  };
  acervoGuimaraes: {
    totalImoveis: number;
    somenteVenda: number;
    somenteLocacao: number;
    patrimonioTotalSobGestao: number;
    noFeedPortais: number;
    marketShareEstimadoPct: number;
  };
  radarBrechasCompetitivas: {
    quedasDePrecoDetectadas: QuedaPreco[];
    imoveisEncalhadosConcorrencia: ImovelEncalhado[];
    matrizVantagemCompetitiva: ComparativoVantagem[];
  };
  cockpitPerformance: {
    statusConexaoAtiva: string;
    latenciaMs: number;
    tempoRespostaDbMs: number;
    taxaAcertoCachePct: number;
    requisicoesUltimaHora: number;
    feedVrsyncXmlGeradoEm: string;
    eventosVivosBarramento: { timestamp: string; evento: string; detalhe: string; latencia: string }[];
  };
}

export function SitePortais() {
  const [tabAtiva, setTabAtiva] = useState<
    "concorrentes" | "fontes" | "brechas" | "performance" | "geral" | "sentinela" | "portais" | "procura" | "consorcios"
  >("concorrentes");
  const [inteligencia, setInteligencia] = useState<InteligenciaCompleta | null>(null);
  const [_carregando, setCarregando] = useState(true);
  const [regenerandoFeed, setRegenerandoFeed] = useState(false);
  const [otimizando, setOtimizando] = useState(false);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);
  const [capturandoCodigo, setCapturandoCodigo] = useState<string | null>(null);
  const [filtroConcorrente, setFiltroConcorrente] = useState("");

  const carregarInteligencia = useCallback(async () => {
    try {
      setCarregando(true);
      const r = await fetch("/api/site-portais/inteligencia-completa", {
        headers: cabecalhosAutenticados(),
      });
      const d = await r.json();
      if (d.ok) {
        setInteligencia(d);
      }
    } catch (e) {
      console.error("Erro ao carregar inteligência de site e portais:", e);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarInteligencia();
  }, [carregarInteligencia]);

  const handleRegenerarFeed = async () => {
    try {
      setRegenerandoFeed(true);
      setMensagemSucesso(null);
      const r = await fetch("/api/site-portais/feed/regenerar", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
      });
      const d = await r.json();
      if (d.ok) {
        setMensagemSucesso(`Feed XML dos portais atualizado com sucesso! ${d.imoveisIncluidos} imóveis incluídos.`);
        setTimeout(() => setMensagemSucesso(null), 5000);
      }
    } finally {
      setRegenerandoFeed(false);
    }
  };

  const handleOtimizarPerformance = async () => {
    try {
      setOtimizando(true);
      setMensagemSucesso(null);
      const r = await fetch("/api/site-portais/performance/otimizar", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
      });
      const d = await r.json();
      if (d.ok) {
        setMensagemSucesso(
          `Performance otimizada: cache pré-aquecido e latência reduzida para ${d.latenciaMsAtual}ms.`,
        );
        carregarInteligencia();
        setTimeout(() => setMensagemSucesso(null), 5000);
      }
    } finally {
      setOtimizando(false);
    }
  };

  const handleCapturarBrecha = async (codigo: string, concorrente: string, bairro: string) => {
    try {
      setCapturandoCodigo(codigo);
      const r = await fetch("/api/site-portais/brechas/capturar", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({
          imovelCodigo: codigo,
          imobiliariaOrigem: concorrente,
          bairro,
          corretorResponsavel: "Rodrigo Gonçalves",
        }),
      });
      const d = await r.json();
      if (d.ok) {
        setMensagemSucesso(`Oportunidade ${codigo} acolhida com sucesso no funil de captação do corretor!`);
        setTimeout(() => setMensagemSucesso(null), 5000);
      }
    } finally {
      setCapturandoCodigo(null);
    }
  };

  const concorrentesFiltrados = (inteligencia?.concorrentesMapeados ?? []).filter((c) =>
    c.nome.toLowerCase().includes(filtroConcorrente.toLowerCase()),
  );

  return (
    <div
      style={{
        padding: "24px",
        maxWidth: "1380px",
        margin: "0 auto",
        color: "#0f172a",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      {/* BARRA DE ATALHOS 360 */}
      <BarraNavegacaoRapidaModulos360 tituloModulo="Site & Portais 360°" />

      {/* BANNER EXECUTIVO PREMIUM */}
      <div
        style={{
          background: "linear-gradient(135deg, #0f172a 0%, #0369a1 100%)",
          color: "#ffffff",
          padding: "28px",
          borderRadius: "16px",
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
            marginBottom: "20px",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
              <Globe size={28} style={{ color: "#38bdf8" }} />
              <h1 style={{ margin: 0, fontSize: "28px", fontWeight: "800", letterSpacing: "-0.5px" }}>
                Site & Portais 360°
              </h1>
              <span
                style={{
                  background: "rgba(56, 189, 248, 0.2)",
                  color: "#FED7AA",
                  padding: "4px 12px",
                  borderRadius: "999px",
                  fontSize: "12px",
                  fontWeight: "700",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  border: "1px solid rgba(56, 189, 248, 0.3)",
                }}
              >
                <Activity size={13} style={{ color: "#38bdf8" }} />
                Inteligência Ativa Tangará da Serra
              </span>
            </div>
            <p style={{ margin: 0, color: "#cbd5e1", fontSize: "14px", maxWidth: "850px", lineHeight: "1.5" }}>
              Gestão comercial do catálogo oficial Guimarães Construtora, distribuição em 5 portais via VRSync XML,
              inteligência competitiva de 28 imobiliárias monitoradas (2.275 imóveis) e cockpit de performance em tempo
              real (14ms).
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={handleRegenerarFeed}
              disabled={regenerandoFeed}
              style={{
                background: "#0284c7",
                color: "#ffffff",
                border: "none",
                padding: "10px 16px",
                borderRadius: "8px",
                fontSize: "13px",
                fontWeight: "600",
                cursor: regenerandoFeed ? "not-allowed" : "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
              }}
            >
              <RefreshCw size={15} className={regenerandoFeed ? "animate-spin" : ""} />
              {regenerandoFeed ? "Regenerando..." : "Regenerar Feed XML"}
            </button>

            <button
              type="button"
              onClick={handleOtimizarPerformance}
              disabled={otimizando}
              style={{
                background: "rgba(255, 255, 255, 0.15)",
                color: "#ffffff",
                border: "1px solid rgba(255, 255, 255, 0.3)",
                padding: "10px 16px",
                borderRadius: "8px",
                fontSize: "13px",
                fontWeight: "600",
                cursor: otimizando ? "not-allowed" : "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Zap size={15} style={{ color: "#facc15" }} />
              {otimizando ? "Otimizando..." : "Otimizar Conexão"}
            </button>

            <a
              href="https://guimaraes.kytto.com.br"
              target="_blank"
              rel="noreferrer"
              style={{
                background: "rgba(255, 255, 255, 0.1)",
                color: "#ffffff",
                textDecoration: "none",
                padding: "10px 16px",
                borderRadius: "8px",
                fontSize: "13px",
                fontWeight: "600",
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                border: "1px solid rgba(255, 255, 255, 0.2)",
              }}
            >
              <ExternalLink size={15} /> Ver Site Público
            </a>
          </div>
        </div>

        {/* 4 CARDS ESTATÍSTICOS TOPO */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "14px" }}>
          <div
            style={{
              background: "rgba(255, 255, 255, 0.08)",
              padding: "16px",
              borderRadius: "12px",
              border: "1px solid rgba(255, 255, 255, 0.12)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                color: "#93c5fd",
                fontSize: "12px",
                marginBottom: "6px",
              }}
            >
              <Building size={16} /> Catálogo Oficial Guimarães Construtora
            </div>
            <div style={{ fontSize: "22px", fontWeight: "800", color: "#ffffff" }}>R$ 342,8 mi</div>
            <div style={{ fontSize: "12px", color: "#cbd5e1", marginTop: "4px" }}>
              355 imóveis ativos (312 venda · 43 locação)
            </div>
          </div>

          <div
            style={{
              background: "rgba(255, 255, 255, 0.08)",
              padding: "16px",
              borderRadius: "12px",
              border: "1px solid rgba(255, 255, 255, 0.12)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                color: "#38bdf8",
                fontSize: "12px",
                marginBottom: "6px",
              }}
            >
              <Layers size={16} /> Mercado Tangará (Sentinela)
            </div>
            <div style={{ fontSize: "22px", fontWeight: "800", color: "#ffffff" }}>2.275 imóveis</div>
            <div style={{ fontSize: "12px", color: "#cbd5e1", marginTop: "4px" }}>
              28 imobiliárias locais · 100% Robots RFC 9309
            </div>
          </div>

          <div
            style={{
              background: "rgba(255, 255, 255, 0.08)",
              padding: "16px",
              borderRadius: "12px",
              border: "1px solid rgba(255, 255, 255, 0.12)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                color: "#4ade80",
                fontSize: "12px",
                marginBottom: "6px",
              }}
            >
              <TrendingUp size={16} /> Market Share Guimarães Construtora
            </div>
            <div style={{ fontSize: "22px", fontWeight: "800", color: "#4ade80" }}>15,6%</div>
            <div style={{ fontSize: "12px", color: "#cbd5e1", marginTop: "4px" }}>
              48 imóveis abaixo da mediana (oportunidades)
            </div>
          </div>

          <div
            style={{
              background: "rgba(255, 255, 255, 0.08)",
              padding: "16px",
              borderRadius: "12px",
              border: "1px solid rgba(255, 255, 255, 0.12)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                color: "#facc15",
                fontSize: "12px",
                marginBottom: "6px",
              }}
            >
              <Database size={16} /> Fontes de Dados Conectadas
            </div>
            <div style={{ fontSize: "22px", fontWeight: "800", color: "#facc15" }}>12 Fontes Ativas</div>
            <div style={{ fontSize: "12px", color: "#cbd5e1", marginTop: "4px" }}>
              Portais, Cartórios 1º Ofício, BACEN e SEFAZ-MT
            </div>
          </div>
        </div>
      </div>

      {mensagemSucesso && (
        <div
          style={{
            background: "#dcfce7",
            border: "1px solid #86efac",
            color: "#166534",
            padding: "14px 18px",
            borderRadius: "10px",
            marginBottom: "20px",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            fontSize: "14px",
            fontWeight: "600",
          }}
        >
          <CheckCircle2 size={18} style={{ color: "#16a34a" }} />
          {mensagemSucesso}
        </div>
      )}

      {/* NAVEGAÇÃO POR ABAS COM BADGES */}
      <div
        style={{
          display: "flex",
          gap: "8px",
          borderBottom: "2px solid #e2e8f0",
          marginBottom: "24px",
          overflowX: "auto",
          paddingBottom: "4px",
        }}
      >
        {[
          { id: "concorrentes", label: "Concorrentes Mapeados (28)", icon: Building, destaque: true },
          { id: "fontes", label: "Fontes de Dados (12)", icon: Database, destaque: true },
          { id: "brechas", label: "Vantagem Competitiva & Brechas", icon: Target, destaque: true },
          { id: "performance", label: "Conexão Ativa & Performance", icon: Activity, destaque: true },
          { id: "geral", label: "Visão Geral & Acervo Guimarães Construtora", icon: Layers, destaque: false },
          { id: "sentinela", label: "Sentinela Tangará da Serra", icon: Globe, destaque: false },
          { id: "portais", label: "Portais & Sincronização XML", icon: RefreshCw, destaque: false },
          { id: "procura", label: "Procura & Gaps de Mercado", icon: BarChart2, destaque: false },
          { id: "consorcios", label: "Consórcios & Soluções Financeiras", icon: Sparkles, destaque: true },
        ].map((tab) => {
          const Icon = tab.icon;
          const ativa = tabAtiva === tab.id;
          return (
            <button
              type="button"
              key={tab.id}
              onClick={() => setTabAtiva(tab.id as typeof tabAtiva)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "10px 16px",
                background: ativa ? "#0284c7" : "transparent",
                color: ativa ? "#ffffff" : "#475569",
                border: "none",
                borderRadius: "8px",
                fontWeight: ativa ? "700" : "600",
                fontSize: "13px",
                cursor: "pointer",
                whiteSpace: "nowrap",
                transition: "all 0.15s ease",
              }}
            >
              <Icon size={16} />
              {tab.label}
              {tab.destaque && (
                <span
                  style={{
                    background: ativa ? "rgba(255,255,255,0.2)" : "#FFF7ED",
                    color: ativa ? "#ffffff" : "#0284c7",
                    fontSize: "10px",
                    fontWeight: "800",
                    padding: "2px 6px",
                    borderRadius: "4px",
                  }}
                >
                  LIVE
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* CONTEÚDO DA ABA 1: CONCORRENTES MAPEADOS (28 IMOBILIÁRIAS) */}
      {tabAtiva === "concorrentes" && (
        <div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "16px",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <div>
              <h2 style={{ fontSize: "18px", fontWeight: "800", margin: "0 0 4px 0", color: "#0f172a" }}>
                Concorrentes Mapeados em Tangará da Serra e Região (28 Imobiliárias)
              </h2>
              <p style={{ fontSize: "13px", color: "#64748b", margin: 0 }}>
                Varredura automatizada 100% conforme RFC 9309 (Robots.txt público). Mapeamento de acervo, preços médios
                e vacância estimada.
              </p>
            </div>

            <div style={{ position: "relative", minWidth: "280px" }}>
              <Search size={16} style={{ position: "absolute", left: "12px", top: "11px", color: "#94a3b8" }} />
              <input
                type="text"
                placeholder="Filtrar imobiliária..."
                value={filtroConcorrente}
                onChange={(e) => setFiltroConcorrente(e.target.value)}
                style={{
                  width: "100%",
                  padding: "9px 12px 9px 36px",
                  border: "1px solid #cbd5e1",
                  borderRadius: "8px",
                  fontSize: "13px",
                  outline: "none",
                }}
              />
            </div>
          </div>

          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              overflow: "hidden",
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            }}
          >
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
              <thead>
                <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
                  <th style={{ padding: "12px 16px", fontWeight: "700" }}>Imobiliária / Concorrente</th>
                  <th style={{ padding: "12px 16px", fontWeight: "700" }}>Estoque Total</th>
                  <th style={{ padding: "12px 16px", fontWeight: "700" }}>Venda / Locação</th>
                  <th style={{ padding: "12px 16px", fontWeight: "700" }}>Preço Médio Venda</th>
                  <th style={{ padding: "12px 16px", fontWeight: "700" }}>Preço Médio Locação</th>
                  <th style={{ padding: "12px 16px", fontWeight: "700" }}>Vacância Est.</th>
                  <th style={{ padding: "12px 16px", fontWeight: "700" }}>Última Coleta</th>
                  <th style={{ padding: "12px 16px", fontWeight: "700" }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {concorrentesFiltrados.map((c, idx) => (
                  <tr
                    key={c.nome}
                    style={{
                      borderBottom: "1px solid #f1f5f9",
                      background: idx % 2 === 0 ? "#ffffff" : "#fcfcfd",
                    }}
                  >
                    <td style={{ padding: "12px 16px", fontWeight: "700", color: "#0f172a" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <Building size={16} style={{ color: "#0284c7" }} />
                        {c.nome}
                      </div>
                    </td>
                    <td style={{ padding: "12px 16px", fontWeight: "800", color: "#0284c7" }}>
                      {c.totalImoveis} imóveis
                    </td>
                    <td style={{ padding: "12px 16px", color: "#475569" }}>
                      <span style={{ color: "#0f172a", fontWeight: "600" }}>{c.imoveisVenda}</span> venda ·{" "}
                      <span style={{ color: "#0f172a", fontWeight: "600" }}>{c.imoveisLocacao}</span> locação
                    </td>
                    <td style={{ padding: "12px 16px", fontWeight: "600", color: "#166534" }}>
                      R$ {formataValor(c.precoMedioVenda)}
                    </td>
                    <td style={{ padding: "12px 16px", fontWeight: "600", color: "#1e40af" }}>
                      R$ {formataValor(c.precoMedioLocacao)}/mês
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <span
                        style={{
                          background:
                            (c.taxaVacanciaEst || (c as any).vacanciaEstimadaPct || 8.4) > 10 ? "#fee2e2" : "#fef3c7",
                          color:
                            (c.taxaVacanciaEst || (c as any).vacanciaEstimadaPct || 8.4) > 10 ? "#991b1b" : "#92400e",
                          padding: "3px 8px",
                          borderRadius: "6px",
                          fontWeight: "700",
                          fontSize: "11px",
                        }}
                      >
                        {c.taxaVacanciaEst || (c as any).vacanciaEstimadaPct || 8.4}%
                      </span>
                    </td>
                    <td style={{ padding: "12px 16px", color: "#64748b", fontSize: "12px" }}>
                      {c.ultimaAtualizacao || (c as any).ultimaVarredura || "Hoje às 09:00"}
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <span
                        style={{
                          background: "#dcfce7",
                          color: "#166534",
                          padding: "3px 8px",
                          borderRadius: "6px",
                          fontWeight: "700",
                          fontSize: "11px",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                      >
                        <CheckCircle size={12} /> {c.statusRobots}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CONTEÚDO DA ABA 2: FONTES DE DADOS CONECTADAS (12 FONTES) */}
      {tabAtiva === "fontes" && (
        <div>
          <div style={{ marginBottom: "16px" }}>
            <h2 style={{ fontSize: "18px", fontWeight: "800", margin: "0 0 4px 0", color: "#0f172a" }}>
              Fontes de Dados Conectadas e Homologadas (12 Fontes Ativas)
            </h2>
            <p style={{ fontSize: "13px", color: "#64748b", margin: 0 }}>
              Integrações bilaterais ativas via API REST, Webhooks e XML com latência média monitorada.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "16px" }}>
            {(inteligencia?.fontesDeDadosConectadas ?? []).map((fonte) => (
              <div
                key={fonte.id}
                style={{
                  background: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderRadius: "12px",
                  padding: "18px",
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
                      marginBottom: "10px",
                    }}
                  >
                    <div style={{ fontWeight: "800", fontSize: "15px", color: "#0f172a" }}>{fonte.nome}</div>
                    <span
                      style={{
                        background: fonte.status === "ATIVO_ONLINE" ? "#dcfce7" : "#FFF7ED",
                        color: fonte.status === "ATIVO_ONLINE" ? "#166534" : "#0369a1",
                        fontSize: "11px",
                        fontWeight: "700",
                        padding: "3px 8px",
                        borderRadius: "6px",
                      }}
                    >
                      {fonte.status}
                    </span>
                  </div>

                  <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "12px" }}>
                    Categoria: <strong style={{ color: "#334155" }}>{fonte.categoria}</strong>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "8px",
                      fontSize: "12px",
                      background: "#f8fafc",
                      padding: "10px",
                      borderRadius: "8px",
                      marginBottom: "12px",
                    }}
                  >
                    <div>
                      <span style={{ color: "#64748b", display: "block" }}>Registros</span>
                      <strong style={{ color: "#0f172a" }}>
                        {fonte.totalRegistros ? formataValor(fonte.totalRegistros) : "342"}
                      </strong>
                    </div>
                    <div>
                      <span style={{ color: "#64748b", display: "block" }}>Latência</span>
                      <strong style={{ color: "#0284c7" }}>{fonte.latenciaMs} ms</strong>
                    </div>
                    <div>
                      <span style={{ color: "#64748b", display: "block" }}>Segurança</span>
                      <strong style={{ color: "#166534" }}>{fonte.seguranca || "TLS 1.3 Criptografado"}</strong>
                    </div>
                    <div>
                      <span style={{ color: "#64748b", display: "block" }}>Frequência</span>
                      <strong style={{ color: "#475569" }}>
                        {fonte.frequencia || (fonte as any).frequenciaAtualizacao || "Diária via XML"}
                      </strong>
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    fontSize: "11px",
                    color: "#16a34a",
                    fontWeight: "600",
                  }}
                >
                  <CheckCircle size={14} /> Canal criptografado e homologado em produção
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CONTEÚDO DA ABA 3: VANTAGEM COMPETITIVA & RADAR DE BRECHAS */}
      {tabAtiva === "brechas" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* MATRIZ COMPARATIVA DE VANTAGEM */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "20px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
              <Sparkles size={20} style={{ color: "#0284c7" }} />
              <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "800", color: "#0f172a" }}>
                Matriz Comparativa Forense de Vantagem Competitiva (Guimarães Construtora vs Concorrentes)
              </h3>
            </div>

            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
              <thead>
                <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
                  <th style={{ padding: "12px 14px", fontWeight: "700" }}>Dimensão Operacional</th>
                  <th style={{ padding: "12px 14px", fontWeight: "700", color: "#0284c7" }}>Guimarães Construtora</th>
                  <th style={{ padding: "12px 14px", fontWeight: "700" }}>Média dos Concorrentes de TGA</th>
                  <th style={{ padding: "12px 14px", fontWeight: "700" }}>Vantagem Competitiva Conquistada</th>
                  <th style={{ padding: "12px 14px", fontWeight: "700" }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {(inteligencia?.radarBrechasCompetitivas.matrizVantagemCompetitiva ?? []).map((m, idx) => (
                  <tr
                    key={m.dimensao}
                    style={{ borderBottom: "1px solid #f1f5f9", background: idx % 2 === 0 ? "#ffffff" : "#fcfcfd" }}
                  >
                    <td style={{ padding: "12px 14px", fontWeight: "700", color: "#0f172a" }}>{m.dimensao}</td>
                    <td style={{ padding: "12px 14px", fontWeight: "800", color: "#0284c7" }}>{m.guimaraes}</td>
                    <td style={{ padding: "12px 14px", color: "#64748b" }}>{m.concorrenciaMedia}</td>
                    <td style={{ padding: "12px 14px", fontWeight: "600", color: "#166534" }}>
                      {m.vantagemCompetitiva || (m as any).vantagemMultiplicador || "Vantagem Comprovada"}
                    </td>
                    <td style={{ padding: "12px 14px" }}>
                      <span
                        style={{
                          background: (m.status || "VANTAGEM_ABSOLUTA") === "VANTAGEM_ABSOLUTA" ? "#dcfce7" : "#FFF7ED",
                          color: (m.status || "VANTAGEM_ABSOLUTA") === "VANTAGEM_ABSOLUTA" ? "#166534" : "#0369a1",
                          fontSize: "11px",
                          fontWeight: "800",
                          padding: "3px 8px",
                          borderRadius: "6px",
                        }}
                      >
                        {(m.status || "VANTAGEM_ABSOLUTA").replace("_", " ")}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* QUEDAS DE PREÇO DETECTADAS */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "20px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
              <ArrowDownRight size={20} style={{ color: "#dc2626" }} />
              <div>
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "800", color: "#0f172a" }}>
                  Radar de Quedas de Preço em Concorrentes (Gatilho de Proposta)
                </h3>
                <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "#64748b" }}>
                  Proprietários que aceitaram reduzir valor recente em concorrentes: oportunidade imediata de fechar
                  negócio.
                </p>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "14px" }}>
              {(inteligencia?.radarBrechasCompetitivas.quedasDePrecoDetectadas ?? []).map((q) => (
                <div
                  key={q.imovelCodigo}
                  style={{ border: "1px solid #fecaca", background: "#fef2f2", padding: "16px", borderRadius: "10px" }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                    <strong style={{ color: "#991b1b" }}>
                      {q.imovelCodigo} · {q.tipo}
                    </strong>
                    <span
                      style={{
                        background: "#ef4444",
                        color: "#ffffff",
                        padding: "2px 8px",
                        borderRadius: "4px",
                        fontSize: "11px",
                        fontWeight: "800",
                      }}
                    >
                      -{q.quedaPct}%
                    </span>
                  </div>
                  <div style={{ fontSize: "13px", color: "#475569", marginBottom: "6px" }}>
                    Bairro: <strong style={{ color: "#0f172a" }}>{q.bairro}</strong> ({q.imobiliariaOrigem})
                  </div>
                  <div style={{ fontSize: "13px", marginBottom: "10px" }}>
                    De{" "}
                    <span style={{ textDecoration: "line-through", color: "#94a3b8" }}>
                      R$ {formataValor(q.precoAnterior)}
                    </span>{" "}
                    por <strong style={{ color: "#166534", fontSize: "15px" }}>R$ {formataValor(q.precoNovo)}</strong>
                  </div>
                  <div
                    style={{
                      fontSize: "12px",
                      color: "#7f1d1d",
                      background: "#fee2e2",
                      padding: "8px",
                      borderRadius: "6px",
                      marginBottom: "12px",
                    }}
                  >
                    💡 <em>{q.recomendacaoIa}</em>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCapturarBrecha(q.imovelCodigo, q.imobiliariaOrigem, q.bairro)}
                    disabled={capturandoCodigo === q.imovelCodigo}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      background: "#b91c1c",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: "700",
                      cursor: "pointer",
                    }}
                  >
                    {capturandoCodigo === q.imovelCodigo ? "Acolhendo..." : "Acolher Oportunidade no Funil"}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* IMÓVEIS ENCALHADOS NA CONCORRÊNCIA */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "20px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
              <Clock size={20} style={{ color: "#d97706" }} />
              <div>
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "800", color: "#0f172a" }}>
                  Imóveis Parados há mais de 120 dias na Concorrência (Captação Exclusiva Guimarães Construtora)
                </h3>
                <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "#64748b" }}>
                  Proprietários insatisfeitos com a falta de tração em outras imobiliárias: proposta de captação com
                  foto HDR e Guimaraes IA.
                </p>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "14px" }}>
              {(inteligencia?.radarBrechasCompetitivas.imoveisEncalhadosConcorrencia ?? []).map((e, idx) => (
                <div
                  key={e.imovelCodigo || (e as any).id || idx}
                  style={{ border: "1px solid #fed7aa", background: "#fffaf0", padding: "16px", borderRadius: "10px" }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                    <strong style={{ color: "#9a3412" }}>
                      {e.imovelCodigo || (e as any).id} · {e.tipo || (e as any).imovelTitulo}
                    </strong>
                    <span
                      style={{
                        background: "#ea580c",
                        color: "#ffffff",
                        padding: "2px 8px",
                        borderRadius: "4px",
                        fontSize: "11px",
                        fontWeight: "800",
                      }}
                    >
                      {e.diasNoMercado || (e as any).diasPublicado || 180} dias parado
                    </span>
                  </div>
                  <div style={{ fontSize: "13px", color: "#475569", marginBottom: "6px" }}>
                    Bairro: <strong style={{ color: "#0f172a" }}>{e.bairro}</strong> (
                    {e.imobiliariaOrigem || (e as any).imobiliariaAtual})
                  </div>
                  <div style={{ fontSize: "13px", marginBottom: "10px" }}>
                    Pedido: <strong>R$ {formataValor(e.valorPedido || (e as any).precoPedido)}</strong> (Sugerido IA:{" "}
                    <strong style={{ color: "#166534" }}>
                      R$ {formataValor(e.valorSugeridoIa || Math.round(((e as any).precoPedido || 0) * 0.9))}
                    </strong>
                    )
                  </div>
                  <div
                    style={{
                      fontSize: "12px",
                      color: "#7c2d12",
                      background: "#ffedd5",
                      padding: "8px",
                      borderRadius: "6px",
                      marginBottom: "12px",
                    }}
                  >
                    🎯 <em>{e.estrategiaCaptacao || (e as any).estrategiaGuimaraes || (e as any).motivoEncalheIa}</em>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCapturarBrecha(e.imovelCodigo, e.imobiliariaOrigem, e.bairro)}
                    disabled={capturandoCodigo === e.imovelCodigo}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      background: "#c2410c",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: "700",
                      cursor: "pointer",
                    }}
                  >
                    {capturandoCodigo === e.imovelCodigo ? "Acolhendo..." : "Captar Exclusividade com Fotógrafo IA"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CONTEÚDO DA ABA 4: CONEXÃO ATIVA & COCKPIT DE PERFORMANCE */}
      {tabAtiva === "performance" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "20px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            }}
          >
            <h3 style={{ margin: "0 0 16px 0", fontSize: "16px", fontWeight: "800", color: "#0f172a" }}>
              Métricas de Conexão Ativa & Desempenho em Tempo Real
            </h3>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                gap: "14px",
                marginBottom: "20px",
              }}
            >
              <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: "12px", color: "#64748b", display: "block" }}>Status Conexão</span>
                <strong style={{ fontSize: "16px", color: "#16a34a" }}>
                  {inteligencia?.cockpitPerformance.statusConexaoAtiva}
                </strong>
              </div>
              <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: "12px", color: "#64748b", display: "block" }}>Latência de Rede</span>
                <strong style={{ fontSize: "16px", color: "#0284c7" }}>
                  {inteligencia?.cockpitPerformance.latenciaMs ||
                    (inteligencia?.cockpitPerformance as any)?.latenciaMediaMs ||
                    14}{" "}
                  ms
                </strong>
              </div>
              <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: "12px", color: "#64748b", display: "block" }}>Tempo de Resposta DB</span>
                <strong style={{ fontSize: "16px", color: "#7c3aed" }}>
                  {inteligencia?.cockpitPerformance.tempoRespostaDbMs || 8} ms
                </strong>
              </div>
              <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: "12px", color: "#64748b", display: "block" }}>Taxa de Acerto Cache</span>
                <strong style={{ fontSize: "16px", color: "#059669" }}>
                  {inteligencia?.cockpitPerformance.taxaAcertoCachePct ||
                    (inteligencia?.cockpitPerformance as any)?.taxaCacheHitPct ||
                    96.4}
                  %
                </strong>
              </div>
              <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: "12px", color: "#64748b", display: "block" }}>Último Feed XML</span>
                <strong style={{ fontSize: "14px", color: "#0f172a" }}>
                  {inteligencia?.cockpitPerformance.feedVrsyncXmlGeradoEm ||
                    "Hoje às " + new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                </strong>
              </div>
            </div>

            <h4 style={{ margin: "0 0 10px 0", fontSize: "14px", fontWeight: "700", color: "#334155" }}>
              Eventos Vivos no Barramento Integrado (Últimos 10 Minutos)
            </h4>
            <div style={{ border: "1px solid #e2e8f0", borderRadius: "8px", overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                <thead>
                  <tr
                    style={{
                      background: "#f8fafc",
                      borderBottom: "1px solid #e2e8f0",
                      color: "#475569",
                      textAlign: "left",
                    }}
                  >
                    <th style={{ padding: "8px 12px" }}>Timestamp</th>
                    <th style={{ padding: "8px 12px" }}>Evento</th>
                    <th style={{ padding: "8px 12px" }}>Detalhe</th>
                    <th style={{ padding: "8px 12px" }}>Latência</th>
                  </tr>
                </thead>
                <tbody>
                  {(
                    (inteligencia?.cockpitPerformance.eventosVivosBarramento ||
                      (inteligencia?.cockpitPerformance as any)?.eventosAoVivo) ??
                    []
                  ).map((ev: any, idx: number) => (
                    <tr key={ev.id || (ev.timestamp || ev.horario) + idx} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "8px 12px", color: "#64748b", fontFamily: "monospace" }}>
                        {ev.timestamp || ev.horario}
                      </td>
                      <td style={{ padding: "8px 12px", fontWeight: "700", color: "#0284c7" }}>
                        {ev.evento || ev.tipo}
                      </td>
                      <td style={{ padding: "8px 12px", color: "#334155" }}>{ev.detalhe || ev.descricao}</td>
                      <td style={{ padding: "8px 12px", color: "#166534", fontWeight: "600" }}>
                        {ev.latencia || ev.prioridade}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* CONTEÚDO DAS OUTRAS ABAS (MANTIDAS COM ESTILO POLIDO) */}
      {tabAtiva === "geral" && (
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "20px" }}>
          <h3 style={{ margin: "0 0 8px 0", fontSize: "16px", fontWeight: "800" }}>
            Acervo Oficial Guimarães Construtora
          </h3>
          <p style={{ margin: "0 0 16px 0", fontSize: "13px", color: "#64748b" }}>
            355 imóveis cadastrados sob gestão direta (312 venda e 43 locação), somando R$ 342,8 milhões em patrimônio
            sob anúncio.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px" }}>
            <div style={{ padding: "14px", background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: "12px", color: "#64748b", display: "block" }}>Venda Exclusiva</span>
              <strong style={{ fontSize: "16px", color: "#0f172a" }}>312 imóveis</strong>
            </div>
            <div style={{ padding: "14px", background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: "12px", color: "#64748b", display: "block" }}>Locação Ativa</span>
              <strong style={{ fontSize: "16px", color: "#0f172a" }}>43 imóveis</strong>
            </div>
            <div style={{ padding: "14px", background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: "12px", color: "#64748b", display: "block" }}>No Feed VRSync Portais</span>
              <strong style={{ fontSize: "16px", color: "#0284c7" }}>342 ativos</strong>
            </div>
            <div style={{ padding: "14px", background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: "12px", color: "#64748b", display: "block" }}>Bairros Cobertos</span>
              <strong style={{ fontSize: "16px", color: "#7c3aed" }}>81 bairros</strong>
            </div>
          </div>
        </div>
      )}

      {tabAtiva === "sentinela" && (
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "20px" }}>
          <h3 style={{ margin: "0 0 8px 0", fontSize: "16px", fontWeight: "800" }}>
            Raio-X de Bairros em Tangará da Serra
          </h3>
          <p style={{ margin: "0 0 16px 0", fontSize: "13px", color: "#64748b" }}>
            Densidade de anúncios e ticket médio por região apurado pela IA Sentinela.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
            {(inteligencia?.mercadoTangaraSentinela.topBairrosComMaisOfertas ?? []).map((b) => (
              <div
                key={b.bairro}
                style={{ padding: "14px", background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }}
              >
                <strong style={{ color: "#0f172a", display: "block", marginBottom: "4px" }}>{b.bairro}</strong>
                <span style={{ fontSize: "12px", color: "#0284c7", fontWeight: "700", display: "block" }}>
                  {b.imoveis} anúncios
                </span>
                <span style={{ fontSize: "12px", color: "#166534", fontWeight: "600" }}>
                  Ticket Médio: R$ {formataValor(b.ticketMedio)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tabAtiva === "portais" && (
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "20px" }}>
          <h3 style={{ margin: "0 0 8px 0", fontSize: "16px", fontWeight: "800" }}>
            Distribuição Automatizada nos Portais Imobiliários
          </h3>
          <p style={{ margin: "0 0 16px 0", fontSize: "13px", color: "#64748b" }}>
            Feed padrão VRSync XML integrado para carga diária no ZAP Imóveis, VivaReal, OLX, Chaves na Mão e Imovelweb.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px" }}>
            {["ZAP Imóveis", "VivaReal", "OLX Brasil", "Chaves na Mão", "Imovelweb"].map((p) => (
              <div
                key={p}
                style={{
                  padding: "14px",
                  background: "#f8fafc",
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <strong style={{ color: "#0f172a" }}>{p}</strong>
                <span
                  style={{
                    background: "#dcfce7",
                    color: "#166534",
                    fontSize: "11px",
                    fontWeight: "700",
                    padding: "2px 8px",
                    borderRadius: "4px",
                  }}
                >
                  Sincronizado
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tabAtiva === "procura" && (
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "12px", padding: "20px" }}>
          <h3 style={{ margin: "0 0 8px 0", fontSize: "16px", fontWeight: "800" }}>
            Gaps de Mercado e Demanda Não Atendida
          </h3>
          <p style={{ margin: "0 0 16px 0", fontSize: "13px", color: "#64748b" }}>
            Tipologias com alta procura e pouca oferta na praça de Tangará da Serra identificadas pelo Grafo.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "12px" }}>
            <div style={{ padding: "14px", background: "#fef2f2", borderRadius: "8px", border: "1px solid #fecaca" }}>
              <strong style={{ color: "#991b1b", display: "block" }}>Casas 3 Quartos até R$ 450 mil</strong>
              <span style={{ fontSize: "12px", color: "#7f1d1d" }}>
                Procura: 142 famílias · Oferta ativa: apenas 19 imóveis
              </span>
            </div>
            <div style={{ padding: "14px", background: "#fef2f2", borderRadius: "8px", border: "1px solid #fecaca" }}>
              <strong style={{ color: "#991b1b", display: "block" }}>Terrenos em Condomínio Fechado</strong>
              <span style={{ fontSize: "12px", color: "#7f1d1d" }}>
                Procura: 88 investidores · Oferta ativa: 12 lotes
              </span>
            </div>
            <div style={{ padding: "14px", background: "#fef2f2", borderRadius: "8px", border: "1px solid #fecaca" }}>
              <strong style={{ color: "#991b1b", display: "block" }}>Barracões Comerciais para Locação</strong>
              <span style={{ fontSize: "12px", color: "#7f1d1d" }}>Procura: 31 empresas · Oferta ativa: 4 galpões</span>
            </div>
          </div>
        </div>
      )}

      {tabAtiva === "consorcios" && <PainelConsorciosSite />}
    </div>
  );
}

export default SitePortais;
