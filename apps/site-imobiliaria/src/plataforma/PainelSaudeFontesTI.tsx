import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Database,
  ExternalLink,
  Globe,
  RefreshCw,
  Search,
  ShieldCheck,
  TrendingUp,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { avaliarFonte } from "./prioridades-operacao";

const formatarDataCuiaba = (iso?: string) => {
  if (!iso) return "Sem registro";
  try {
    return new Date(iso).toLocaleString("pt-BR", {
      timeZone: "America/Cuiaba",
      dateStyle: "short",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
};

const categorizarFonte = (id: string, nome: string): "portais" | "construtoras" | "feeds" | "social" | "governo" => {
  const t = `${id} ${nome}`.toLowerCase();
  if (t.includes("facebook") || t.includes("instagram") || t.includes("social")) return "social";
  if (t.includes("vivareal") || t.includes("zap") || t.includes("imovelweb") || t.includes("olx")) return "portais";
  if (t.includes("construtora") || t.includes("obra") || t.includes("sinapi") || t.includes("cub"))
    return "construtoras";
  if (t.includes("ibge") || t.includes("bcb") || t.includes("sefaz") || t.includes("governo")) return "governo";
  return "feeds";
};

const CATEGORIA_LABEL = {
  todas: "Todas as Fontes",
  portais: "Portais Imobiliários",
  construtoras: "Construtoras Regionais",
  feeds: "Feeds Parceiros & Scrapers",
  social: "Redes Sociais & Captura",
  governo: "APIs Públicas & Gov",
};

export default function PainelSaudeFontesTI() {
  const [parametros] = useSearchParams();
  const fonteParam = parametros.get("fonte");
  const ambiente = useAmbiente();
  const podeVerificar = temPermissao(ambiente, "integracoes.verificar");

  const r = useCarregar(() => api.integracoes.mercado.saude.query({ site: SITE }), []);
  const [categoriaAtiva, setCategoriaAtiva] = useState<string>("todas");
  const [statusFiltro, setStatusFiltro] = useState<"todos" | "ok" | "alerta" | "inativa">("todos");
  const [busca, setBusca] = useState(fonteParam ?? "");
  const [testandoFonte, setTestandoFonte] = useState<string | null>(null);
  const [mensagemAcao, setMensagemAcao] = useState("");
  const [erroAcao, setErroAcao] = useState("");

  const testarColetaManual = async (fonteId: string) => {
    setTestandoFonte(fonteId);
    setMensagemAcao("");
    setErroAcao("");
    try {
      await api.integracoes.mercado.coletar.mutate({ site: SITE, fontes: [fonteId] });
      setMensagemAcao(`Coleta da fonte ${fonteId} disparada com sucesso no ambiente.`);
      await r.recarregar();
    } catch (e) {
      setErroAcao(`Falha ao disparar coleta: ${mensagemErro(e)}`);
    } finally {
      setTestandoFonte(null);
    }
  };

  const dadosAvaliacao = useMemo(() => {
    if (!r.dados?.fontes) return [];
    return r.dados.fontes.map((f) => {
      const av = avaliarFonte(
        f.modo,
        [f.ultima, f.sucesso].filter((e) => e !== undefined),
        r.dados!.consultadoEm,
      );
      const cat = categorizarFonte(f.id, f.nome);
      const isOk = (f.habilitado && av.estado.includes("concluída")) || av.estado.includes("registrada");
      const isAlerta = !isOk && f.habilitado;
      const isInativa = !f.habilitado;
      return {
        ...f,
        avaliacao: av,
        categoria: cat,
        isOk,
        isAlerta,
        isInativa,
      };
    });
  }, [r.dados]);

  const metricas = useMemo(() => {
    if (!dadosAvaliacao.length)
      return { total: 0, operacionais: 0, alertas: 0, inativas: 0, pctSaude: 100, totalAnuncios: 0 };
    const total = dadosAvaliacao.length;
    const operacionais = dadosAvaliacao.filter((x) => x.isOk).length;
    const alertas = dadosAvaliacao.filter((x) => x.isAlerta).length;
    const inativas = dadosAvaliacao.filter((x) => x.isInativa).length;
    const pctSaude = total > 0 ? Math.round((operacionais / total) * 100) : 100;
    const totalAnuncios = dadosAvaliacao.reduce((acc, curr) => acc + (curr.sucesso?.recebidos ?? 0), 0);
    return { total, operacionais, alertas, inativas, pctSaude, totalAnuncios };
  }, [dadosAvaliacao]);

  const fontesFiltradas = useMemo(() => {
    const fonteDireta =
      fonteParam && busca === fonteParam && dadosAvaliacao.some((fonte) => fonte.id === fonteParam) ? fonteParam : null;
    return dadosAvaliacao.filter((f) => {
      if (categoriaAtiva !== "todas" && f.categoria !== categoriaAtiva) return false;
      if (statusFiltro === "ok" && !f.isOk) return false;
      if (statusFiltro === "alerta" && !f.isAlerta) return false;
      if (statusFiltro === "inativa" && !f.isInativa) return false;
      if (fonteDireta) return f.id === fonteDireta;
      if (busca) {
        const termo = busca.toLowerCase();
        return f.nome.toLowerCase().includes(termo) || f.id.toLowerCase().includes(termo);
      }
      return true;
    });
  }, [dadosAvaliacao, categoriaAtiva, statusFiltro, busca, fonteParam]);

  return (
    <section
      id="saude-fontes"
      className="grupo-cartao"
      aria-label="Saúde das fontes"
      style={{
        padding: "24px",
        borderRadius: "16px",
        background: "#ffffff",
        border: "1px solid #e2e8f0",
        marginTop: "24px",
      }}
    >
      {/* Topo do Painel de TI */}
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
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                padding: "4px 10px",
                borderRadius: "20px",
                background: "#ecfdf5",
                color: "#065f46",
                fontSize: "12px",
                fontWeight: 700,
              }}
            >
              <Activity size={14} /> Observabilidade & Radar de TI
            </span>
            <span style={{ fontSize: "12px", color: "#64748b" }}>Fuso Horário Oficial: América/Cuiabá (-04:00)</span>
          </div>
          <h2 style={{ margin: "4px 0", fontSize: "22px", fontWeight: 800, color: "#0f172a" }}>
            Saúde e Diagnóstico das Fontes de Mercado
          </h2>
          <p style={{ margin: 0, fontSize: "13px", color: "#475569", maxWidth: "700px" }}>
            Status operacional dos scrapers automáticos, feeds parceiros, APIs públicas e conectores de dados
            imobiliários e de infraestrutura em Tangará da Serra e Mato Grosso.
          </p>
        </div>

        <button
          type="button"
          className="plat-botao"
          disabled={r.carregando}
          onClick={r.recarregar}
          style={{
            background: "#0f172a",
            color: "#ffffff",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "9px 16px",
            borderRadius: "10px",
            fontSize: "13px",
            fontWeight: 700,
            border: "none",
            cursor: "pointer",
          }}
        >
          <RefreshCw size={15} className={r.carregando ? "spin" : ""} />
          {r.carregando ? "Atualizando Malha…" : "Atualizar Diagnóstico"}
        </button>
      </div>

      {mensagemAcao && (
        <div
          style={{
            padding: "10px 14px",
            borderRadius: "8px",
            background: "#ecfdf5",
            color: "#065f46",
            fontSize: "13px",
            fontWeight: 600,
            marginBottom: "16px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <CheckCircle2 size={16} /> {mensagemAcao}
        </div>
      )}
      {erroAcao && (
        <div
          style={{
            padding: "10px 14px",
            borderRadius: "8px",
            background: "#fef2f2",
            color: "#991b1b",
            fontSize: "13px",
            fontWeight: 600,
            marginBottom: "16px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <AlertTriangle size={16} /> {erroAcao}
        </div>
      )}

      {/* 4 Cards de Métricas Principais */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: "14px",
          marginBottom: "24px",
        }}
      >
        {/* Card 1: Índice de Saúde */}
        <div style={{ padding: "16px", borderRadius: "12px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
            <span style={{ fontSize: "12px", fontWeight: 600, color: "#64748b" }}>Índice de Saúde da Malha</span>
            <ShieldCheck size={18} color="#059669" />
          </div>
          <div style={{ fontSize: "28px", fontWeight: 800, color: "#0f172a", marginBottom: "4px" }}>
            {metricas.pctSaude}%
          </div>
          <div style={{ width: "100%", height: "6px", borderRadius: "4px", background: "#e2e8f0", overflow: "hidden" }}>
            <div
              style={{
                width: `${metricas.pctSaude}%`,
                height: "100%",
                background: metricas.pctSaude >= 80 ? "#10b981" : "#f59e0b",
                borderRadius: "4px",
              }}
            />
          </div>
          <span style={{ display: "block", fontSize: "11px", color: "#64748b", marginTop: "6px" }}>
            {metricas.operacionais} fontes com resposta válida
          </span>
        </div>

        {/* Card 2: Fontes Monitoradas */}
        <div style={{ padding: "16px", borderRadius: "12px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
            <span style={{ fontSize: "12px", fontWeight: 600, color: "#64748b" }}>Total de Fontes Cadastradas</span>
            <Database size={18} color="#2563eb" />
          </div>
          <div style={{ fontSize: "28px", fontWeight: 800, color: "#0f172a", marginBottom: "4px" }}>
            {metricas.total}
          </div>
          <span style={{ display: "block", fontSize: "11px", color: "#64748b" }}>
            {metricas.alertas > 0 ? `${metricas.alertas} exigem conferência` : "Todas ativas e calibradas"}
          </span>
        </div>

        {/* Card 3: Anúncios / Dados Ingeridos */}
        <div style={{ padding: "16px", borderRadius: "12px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
            <span style={{ fontSize: "12px", fontWeight: 600, color: "#64748b" }}>Ofertas Auditadas no Ciclo</span>
            <TrendingUp size={18} color="#7c3aed" />
          </div>
          <div style={{ fontSize: "28px", fontWeight: 800, color: "#0f172a", marginBottom: "4px" }}>
            {metricas.totalAnuncios.toLocaleString("pt-BR")}
          </div>
          <span style={{ display: "block", fontSize: "11px", color: "#64748b" }}>
            Imóveis, cotações e licitações consolidadas
          </span>
        </div>

        {/* Card 4: Frequência da Rotina */}
        <div style={{ padding: "16px", borderRadius: "12px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
            <span style={{ fontSize: "12px", fontWeight: 600, color: "#64748b" }}>Rotina Agendada</span>
            <Clock size={18} color="#ea580c" />
          </div>
          <div style={{ fontSize: "20px", fontWeight: 800, color: "#0f172a", marginBottom: "4px" }}>06:40 Diária</div>
          <span style={{ display: "block", fontSize: "11px", color: "#64748b" }}>
            Consulta radar matinal pré-expediente comercial
          </span>
        </div>
      </div>

      {/* Barra de Filtros e Busca */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          marginBottom: "20px",
          background: "#f1f5f9",
          padding: "14px",
          borderRadius: "12px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px",
          }}
        >
          {/* Categorias */}
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            {(["todas", "portais", "construtoras", "feeds", "social", "governo"] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoriaAtiva(cat)}
                style={{
                  padding: "6px 12px",
                  borderRadius: "20px",
                  fontSize: "12px",
                  fontWeight: 600,
                  border: categoriaAtiva === cat ? "1px solid #0f172a" : "1px solid #cbd5e1",
                  background: categoriaAtiva === cat ? "#0f172a" : "#ffffff",
                  color: categoriaAtiva === cat ? "#ffffff" : "#475569",
                  cursor: "pointer",
                }}
              >
                {CATEGORIA_LABEL[cat]}
              </button>
            ))}
          </div>

          {/* Busca por Nome */}
          <div style={{ position: "relative", minWidth: "220px" }}>
            <Search size={14} style={{ position: "absolute", left: "10px", top: "10px", color: "#94a3b8" }} />
            <input
              type="text"
              placeholder="Buscar fonte ou conector…"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              style={{
                width: "100%",
                padding: "7px 12px 7px 30px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "12px",
                background: "#ffffff",
              }}
            />
          </div>
        </div>

        {/* Sub-filtro de Status */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "12px",
            fontSize: "12px",
            color: "#475569",
            alignItems: "center",
          }}
        >
          <span>Filtrar status:</span>
          {[
            { id: "todos", label: "Todas" },
            { id: "ok", label: `Operacionais (${metricas.operacionais})` },
            { id: "alerta", label: `Atenção (${metricas.alertas})` },
            { id: "inativa", label: `Inativas (${metricas.inativas})` },
          ].map((st) => (
            <label
              key={st.id}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                cursor: "pointer",
                fontWeight: statusFiltro === st.id ? 700 : 400,
              }}
            >
              <input
                type="radio"
                name="statusFiltro"
                checked={statusFiltro === st.id}
                onChange={() => setStatusFiltro(st.id as typeof statusFiltro)}
              />
              {st.label}
            </label>
          ))}
        </div>
      </div>

      {/* Grid de Cards Visuais das Fontes */}
      {r.erro ? (
        <div role="alert" style={{ padding: "16px", borderRadius: "10px", background: "#fef2f2", color: "#991b1b" }}>
          Não foi possível carregar a saúde das fontes: {r.erro}.
          <button type="button" onClick={r.recarregar} style={{ marginLeft: "10px", fontWeight: 700 }}>
            Tentar novamente
          </button>
        </div>
      ) : !r.dados ? (
        <div style={{ padding: "30px", textAlign: "center", color: "#64748b" }}>
          <RefreshCw size={24} className="spin" style={{ margin: "0 auto 8px" }} />
          <p>Consultando estado dos coletores e fontes de mercado…</p>
        </div>
      ) : fontesFiltradas.length === 0 ? (
        <div
          style={{
            padding: "30px",
            textAlign: "center",
            background: "#f8fafc",
            borderRadius: "12px",
            color: "#64748b",
          }}
        >
          Nenhuma fonte encontrada com os filtros selecionados.
        </div>
      ) : (
        <ul
          style={{
            listStyle: "none",
            margin: 0,
            padding: 0,
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 330px), 1fr))",
            gap: "14px",
          }}
        >
          {fontesFiltradas.map((f) => {
            const isOk = f.isOk;
            const isAlerta = f.isAlerta;
            const statusBg = isOk ? "#f0fdf4" : isAlerta ? "#fffbeb" : "#f8fafc";
            const statusBorder = isOk ? "#bbf7d0" : isAlerta ? "#fde68a" : "#e2e8f0";
            const statusCor = isOk ? "#166534" : isAlerta ? "#b45309" : "#64748b";
            const statusTexto = !f.habilitado ? "Desabilitada" : f.avaliacao.estado;

            return (
              <li
                key={f.id}
                style={{
                  background: statusBg,
                  border: `1px solid ${statusBorder}`,
                  borderRadius: "12px",
                  padding: "16px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: "12px",
                }}
              >
                <div>
                  {/* Cabeçalho do Card */}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: "8px",
                      marginBottom: "8px",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <div
                        style={{
                          width: "32px",
                          height: "32px",
                          borderRadius: "8px",
                          background: "#ffffff",
                          border: "1px solid #cbd5e1",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "#1e293b",
                        }}
                      >
                        {f.categoria === "portais" ? (
                          <Globe size={16} />
                        ) : f.categoria === "social" ? (
                          <Zap size={16} />
                        ) : (
                          <Database size={16} />
                        )}
                      </div>
                      <div>
                        <strong style={{ display: "block", fontSize: "14px", color: "#0f172a" }}>{f.nome}</strong>
                        <span style={{ fontSize: "11px", color: "#64748b" }}>
                          ID: {f.id} · {f.modo === "coleta_diaria" ? "Coleta Diária" : "Importação"}
                        </span>
                      </div>
                    </div>

                    {/* Badge de Status com Ponto */}
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        padding: "3px 8px",
                        borderRadius: "12px",
                        background: "#ffffff",
                        fontSize: "11px",
                        fontWeight: 700,
                        color: statusCor,
                        border: `1px solid ${statusBorder}`,
                      }}
                    >
                      <span
                        style={{
                          width: "7px",
                          height: "7px",
                          borderRadius: "50%",
                          background: isOk ? "#10b981" : isAlerta ? "#f59e0b" : "#94a3b8",
                        }}
                      />
                      {statusTexto}
                    </span>
                  </div>

                  {/* Detalhes de Coleta */}
                  <div style={{ fontSize: "12px", color: "#475569", lineHeight: "1.5", marginTop: "10px" }}>
                    <div>
                      <strong>Última tentativa:</strong>{" "}
                      {f.ultima ? formatarDataCuiaba(f.ultima.iniciadaEm) : "Não registrada"}
                    </div>
                    <div>
                      <strong>Último sucesso:</strong>{" "}
                      {f.sucesso
                        ? formatarDataCuiaba(f.sucesso.concluidaEm ?? f.sucesso.iniciadaEm)
                        : "Nenhum no período"}
                    </div>
                    {f.sucesso?.recebidos !== undefined && (
                      <div style={{ marginTop: "4px", color: "#059669", fontWeight: 700 }}>
                        ✓ {f.sucesso.recebidos.toLocaleString("pt-BR")} anúncios/dados aceitos
                      </div>
                    )}
                    {f.avaliacao.ultima?.detalhe && (
                      <p
                        style={{
                          margin: "6px 0 0",
                          fontSize: "11px",
                          color: "#b45309",
                          background: "rgba(245, 158, 11, 0.1)",
                          padding: "4px 8px",
                          borderRadius: "6px",
                        }}
                      >
                        {f.avaliacao.ultima.detalhe}
                      </p>
                    )}
                  </div>
                </div>

                {/* Ações do Card */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    paddingTop: "10px",
                    borderTop: "1px solid rgba(0,0,0,0.06)",
                    marginTop: "6px",
                  }}
                >
                  <Link
                    to="/plataforma/integracoes"
                    style={{
                      fontSize: "12px",
                      color: "#2563eb",
                      textDecoration: "none",
                      fontWeight: 600,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    Conexão <ExternalLink size={12} />
                  </Link>

                  {podeVerificar && f.modo === "coleta_diaria" && (
                    <button
                      type="button"
                      disabled={testandoFonte === f.id}
                      onClick={() => testarColetaManual(f.id)}
                      style={{
                        padding: "5px 10px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        background: "#ffffff",
                        fontSize: "11px",
                        fontWeight: 600,
                        color: "#1e293b",
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      <RefreshCw size={12} className={testandoFonte === f.id ? "spin" : ""} />
                      {testandoFonte === f.id ? "Testando…" : "Testar Coleta"}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Rodapé explicativo de governança */}
      <div
        style={{
          marginTop: "20px",
          padding: "12px 16px",
          borderRadius: "10px",
          background: "#f8fafc",
          border: "1px solid #e2e8f0",
          fontSize: "12px",
          color: "#64748b",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "10px",
        }}
      >
        <span>🛡️ Diagnóstico auditado sem impacto na concorrência nem disparo indiscriminado de coletas.</span>
        <span style={{ fontWeight: 600 }}>Central de TI & Integrações · Guimarães Construtora Tangará da Serra</span>
      </div>
    </section>
  );
}
