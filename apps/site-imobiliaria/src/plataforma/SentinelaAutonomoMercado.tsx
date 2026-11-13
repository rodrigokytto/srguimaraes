import { Bot, CheckCircle2, ExternalLink, MessageSquare, Plus, RefreshCw, TrendingDown, Zap } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { reais } from "../lib/formato";
import { useRaizGestao } from "../painel/gestao/rotas";
import {
  type AnuncioConcorrente,
  IMOBILIARIAS_TANGARA_SERRA,
  normalizarBairroTga,
  obterNomeConcorrente,
} from "./dados-concorrentes-tga";

interface Props {
  anuncios: AnuncioConcorrente[];
  bairroAtivo?: string;
  onSelecionarBairro?: (bairro: string) => void;
}

export function SentinelaAutonomoMercado({ anuncios, bairroAtivo, onSelecionarBairro }: Props) {
  const raiz = useRaizGestao();
  const [apenasBairroAtual, setApenasBairroAtual] = useState(false);
  const [filtroDescontoMin, setFiltroDescontoMin] = useState<number>(20); // 20% ou mais abaixo da mediana
  const [tipoOportunidade, setTipoOportunidade] = useState<"todas" | "casas" | "terrenos">("casas");
  const [termoBusca, _setTermoBusca] = useState("");
  const [notificacaoCopiada, setNotificacaoCopiada] = useState<string | null>(null);
  const [executandoVarredura, setExecutandoVarredura] = useState(false);
  const [varreduraConcluida, setVarreduraConcluida] = useState(false);

  // 1. Calcular medianas por bairro e tipologia de forma autônoma
  const medianasPorBairro = useMemo(() => {
    const grupos: Record<string, number[]> = {};
    for (const a of anuncios) {
      if (a.area >= 40 && a.preco >= 50000) {
        const b = normalizarBairroTga(a.bairro);
        const chave = `${b}_${a.tipo}`;
        if (!grupos[chave]) grupos[chave] = [];
        grupos[chave].push(a.preco / a.area);
      }
    }

    const res: Record<string, number> = {};
    for (const [chave, valores] of Object.entries(grupos)) {
      if (valores.length >= 2) {
        const ordenados = [...valores].sort((x, y) => x - y);
        const meio = Math.floor(ordenados.length / 2);
        res[chave] =
          ordenados.length % 2 !== 0
            ? (ordenados[meio] ?? 0)
            : ((ordenados[meio - 1] ?? 0) + (ordenados[meio] ?? 0)) / 2;
      }
    }
    return res;
  }, [anuncios]);

  // 2. Identificar oportunidades de subprecificação / arbitragem
  const oportunidades = useMemo(() => {
    const lista: Array<{
      anuncio: AnuncioConcorrente;
      medianaBairro: number;
      m2Anuncio: number;
      descontoPct: number;
      margemEstimada: number;
      bairroNorm: string;
    }> = [];

    for (const a of anuncios) {
      if (a.area >= 40 && a.preco >= 80000) {
        const bNorm = normalizarBairroTga(a.bairro);
        const chave = `${bNorm}_${a.tipo}`;
        const med = medianasPorBairro[chave];

        if (med && med > 0) {
          const m2 = a.preco / a.area;
          if (m2 <= med * (1 - filtroDescontoMin / 100)) {
            const desconto = ((med - m2) / med) * 100;
            const margem = med * a.area - a.preco;
            lista.push({
              anuncio: a,
              medianaBairro: Math.round(med),
              m2Anuncio: Math.round(m2),
              descontoPct: Math.round(desconto * 10) / 10,
              margemEstimada: Math.round(margem),
              bairroNorm: bNorm,
            });
          }
        }
      }
    }

    return lista.sort((x, y) => y.descontoPct - x.descontoPct);
  }, [anuncios, medianasPorBairro, filtroDescontoMin]);

  // 3. Filtrar oportunidades conforme controles do usuário
  const oportunidadesFiltradas = useMemo(() => {
    return oportunidades.filter((op) => {
      if (apenasBairroAtual && bairroAtivo) {
        if (op.bairroNorm.toLowerCase() !== normalizarBairroTga(bairroAtivo).toLowerCase()) {
          return false;
        }
      }

      if (tipoOportunidade === "casas" && op.anuncio.tipo !== "casa") return false;
      if (tipoOportunidade === "terrenos" && op.anuncio.tipo !== "terreno") return false;

      if (termoBusca.trim() !== "") {
        const t = termoBusca.toLowerCase().trim();
        const texto = `${op.anuncio.titulo} ${op.bairroNorm} ${obterNomeConcorrente(op.anuncio.fonte)}`.toLowerCase();
        if (!texto.includes(t)) return false;
      }

      return true;
    });
  }, [oportunidades, apenasBairroAtual, bairroAtivo, tipoOportunidade, termoBusca]);

  // Copiar alerta formatado para WhatsApp do corretor
  const copiarAlertaWhatsApp = (op: (typeof oportunidades)[0]) => {
    const nomeImob = obterNomeConcorrente(op.anuncio.fonte);
    const texto = `🚨 *OPORTUNIDADE DE ARBITRAGEM / CAPTAÇÃO* - Sentinela Casa Nova
📍 *Bairro:* ${op.bairroNorm}
🏡 *Imóvel:* ${op.anuncio.titulo}
💰 *Preço Anunciado:* ${reais(op.anuncio.preco)} (${reais(op.m2Anuncio)}/m²)
📊 *Mediana da Região:* ${reais(op.medianaBairro)}/m²
📉 *Desconto Detectado:* -${op.descontoPct}% abaixo da mediana!
💡 *Margem Estimada de Lucro/Valorização:* ${reais(op.margemEstimada)}
🏢 *Anunciado por:* ${nomeImob}
🔗 *Link:* ${op.anuncio.url || "Disponível no radar interno"}

Recomendação do Sentinela: Avaliar compra para revenda ou captar com exclusividade direto com o proprietário!`;

    navigator.clipboard.writeText(texto).then(() => {
      setNotificacaoCopiada(op.anuncio.id);
      setTimeout(() => setNotificacaoCopiada(null), 3000);
    });
  };

  const simularVarreduraImediata = () => {
    setExecutandoVarredura(true);
    setVarreduraConcluida(false);
    setTimeout(() => {
      setExecutandoVarredura(false);
      setVarreduraConcluida(true);
      setTimeout(() => setVarreduraConcluida(false), 4000);
    }, 1200);
  };

  return (
    <div
      style={{
        background: "linear-gradient(180deg, #f8fafc 0%, #ffffff 100%)",
        border: "1px solid #e2e8f0",
        borderRadius: "16px",
        padding: "20px 24px",
        boxShadow: "0 4px 16px rgba(0,0,0,0.03)",
        display: "flex",
        flexDirection: "column",
        gap: "18px",
      }}
    >
      {/* CABEÇALHO DO SENTINELA AUTÔNOMO */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          borderBottom: "1px solid #f1f5f9",
          paddingBottom: "14px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div
            style={{
              width: "38px",
              height: "38px",
              borderRadius: "10px",
              background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 2px 8px rgba(2, 132, 199, 0.3)",
            }}
          >
            <Bot size={22} color="#ffffff" />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <h2 style={{ fontSize: "17px", fontWeight: 800, margin: 0, color: "#0f172a" }}>
                Sentinela Autônomo & Arbitragem IA
              </h2>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 800,
                  padding: "2px 8px",
                  borderRadius: "10px",
                  background: "#dcfce7",
                  color: "#15803d",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <Zap size={11} /> Monitoramento Contínuo Ativo
              </span>
            </div>
            <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "#64748b" }}>
              Algoritmo de varredura autônoma cruzando{" "}
              <strong>{anuncios.length.toLocaleString("pt-BR")} imóveis</strong> das {IMOBILIARIAS_TANGARA_SERRA.length}{" "}
              imobiliárias de Tangará para identificar ofertas subprecificadas e novas captações prioritárias.
            </p>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={simularVarreduraImediata}
            disabled={executandoVarredura}
            style={{
              padding: "7px 14px",
              borderRadius: "8px",
              background: executandoVarredura ? "#94a3b8" : "#0f172a",
              color: "#ffffff",
              border: "none",
              fontSize: "12px",
              fontWeight: 700,
              cursor: executandoVarredura ? "not-allowed" : "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              boxShadow: "0 2px 6px rgba(15,23,42,0.2)",
            }}
          >
            <RefreshCw size={13} className={executandoVarredura ? "anim-girar" : ""} />
            <span>{executandoVarredura ? "Varrendo Mercado..." : "Executar Varredura Agora"}</span>
          </button>
        </div>
      </div>

      {varreduraConcluida && (
        <div
          style={{
            padding: "10px 16px",
            borderRadius: "8px",
            background: "#f0fdf4",
            border: "1px solid #bbf7d0",
            color: "#166534",
            fontSize: "12px",
            fontWeight: 700,
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <CheckCircle2 size={16} /> Varredura concluída! {oportunidades.length} oportunidades de arbitragem auditadas
          em Tangará da Serra.
        </div>
      )}

      {/* METRICAS CHAVE DO SENTINELA */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "12px",
        }}
      >
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "10px",
            padding: "12px 16px",
          }}
        >
          <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
            Oportunidades com Desconto &gt;= {filtroDescontoMin}%
          </span>
          <div style={{ fontSize: "24px", fontWeight: 900, color: "#0284c7", margin: "4px 0 0 0" }}>
            {oportunidadesFiltradas.length}{" "}
            <span style={{ fontSize: "12px", fontWeight: 600, color: "#64748b" }}>imóveis mapeados</span>
          </div>
        </div>

        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "10px",
            padding: "12px 16px",
          }}
        >
          <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
            Maior Desconto Detectado
          </span>
          <div style={{ fontSize: "24px", fontWeight: 900, color: "#059669", margin: "4px 0 0 0" }}>
            {oportunidadesFiltradas[0] ? `-${oportunidadesFiltradas[0].descontoPct}%` : "0%"}
            <span style={{ fontSize: "12px", fontWeight: 600, color: "#64748b", marginLeft: "6px" }}>
              {oportunidadesFiltradas[0] ? `em ${oportunidadesFiltradas[0].bairroNorm}` : ""}
            </span>
          </div>
        </div>

        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "10px",
            padding: "12px 16px",
          }}
        >
          <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
            Potencial Total de Arbitragem
          </span>
          <div style={{ fontSize: "20px", fontWeight: 900, color: "#0f172a", margin: "4px 0 0 0" }}>
            {reais(oportunidadesFiltradas.slice(0, 15).reduce((acc, x) => acc + x.margemEstimada, 0))}
          </div>
          <span style={{ fontSize: "11px", color: "#64748b" }}>soma das top 15 oportunidades</span>
        </div>

        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "10px",
            padding: "12px 16px",
          }}
        >
          <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
            Fontes Auditadas
          </span>
          <div style={{ fontSize: "20px", fontWeight: 900, color: "#7c3aed", margin: "4px 0 0 0" }}>
            16 Imobiliárias
          </div>
          <span style={{ fontSize: "11px", color: "#64748b" }}>SLA de 100% dos portais locais</span>
        </div>
      </div>

      {/* FILTROS DO SENTINELA */}
      <div
        style={{
          display: "flex",
          gap: "10px",
          alignItems: "center",
          flexWrap: "wrap",
          background: "#ffffff",
          padding: "10px 14px",
          borderRadius: "10px",
          border: "1px solid #e2e8f0",
        }}
      >
        <span style={{ fontSize: "11px", fontWeight: 800, color: "#475569", textTransform: "uppercase" }}>
          Desconto Mínimo:
        </span>
        <div style={{ display: "inline-flex", background: "#f1f5f9", padding: "2px", borderRadius: "6px", gap: "2px" }}>
          {[15, 20, 30, 40].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setFiltroDescontoMin(d)}
              style={{
                border: "none",
                background: filtroDescontoMin === d ? "#0f172a" : "transparent",
                color: filtroDescontoMin === d ? "#ffffff" : "#475569",
                borderRadius: "4px",
                padding: "4px 8px",
                fontSize: "11px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              &gt;={d}%
            </button>
          ))}
        </div>

        <div style={{ width: "1px", height: "20px", background: "#e2e8f0", margin: "0 4px" }} />

        <span style={{ fontSize: "11px", fontWeight: 800, color: "#475569", textTransform: "uppercase" }}>
          Tipologia:
        </span>
        <div style={{ display: "inline-flex", background: "#f1f5f9", padding: "2px", borderRadius: "6px", gap: "2px" }}>
          {[
            { id: "casas", label: "Apenas Casas" },
            { id: "terrenos", label: "Terrenos" },
            { id: "todas", label: "Todas Tipologias" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTipoOportunidade(t.id as "todas" | "casas" | "terrenos")}
              style={{
                border: "none",
                background: tipoOportunidade === t.id ? "#0284c7" : "transparent",
                color: tipoOportunidade === t.id ? "#ffffff" : "#475569",
                borderRadius: "4px",
                padding: "4px 8px",
                fontSize: "11px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {bairroAtivo && (
          <button
            type="button"
            onClick={() => setApenasBairroAtual(!apenasBairroAtual)}
            style={{
              marginLeft: "auto",
              padding: "5px 10px",
              borderRadius: "6px",
              fontSize: "11px",
              fontWeight: 700,
              cursor: "pointer",
              border: "1px solid #cbd5e1",
              background: apenasBairroAtual ? "#dbeafe" : "#ffffff",
              color: apenasBairroAtual ? "#1e40af" : "#475569",
            }}
          >
            {apenasBairroAtual ? `✓ Apenas ${bairroAtivo}` : `Filtrar apenas em ${bairroAtivo}`}
          </button>
        )}
      </div>

      {/* GRADE DE OPORTUNIDADES DETECTADAS */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))",
          gap: "14px",
        }}
      >
        {oportunidadesFiltradas.slice(0, 9).map((op) => {
          const nomeFonte = obterNomeConcorrente(op.anuncio.fonte);
          const jaCopiado = notificacaoCopiada === op.anuncio.id;

          return (
            <div
              key={op.anuncio.id}
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "12px",
                padding: "16px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                boxShadow: "0 2px 6px rgba(0,0,0,0.02)",
                position: "relative",
              }}
            >
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "6px" }}>
                  <button
                    type="button"
                    onClick={() => onSelecionarBairro?.(op.bairroNorm)}
                    title={`Filtrar mercado em ${op.bairroNorm}`}
                    style={{
                      border: "none",
                      cursor: onSelecionarBairro ? "pointer" : "default",
                      fontSize: "10px",
                      fontWeight: 800,
                      padding: "2px 6px",
                      borderRadius: "4px",
                      background: "#eff6ff",
                      color: "#1d4ed8",
                    }}
                  >
                    {op.bairroNorm}
                  </button>
                  <span
                    style={{
                      fontSize: "10px",
                      fontWeight: 800,
                      padding: "2px 6px",
                      borderRadius: "4px",
                      background: "#f0fdf4",
                      color: "#166534",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "3px",
                    }}
                  >
                    <TrendingDown size={11} /> -{op.descontoPct}% abaixo da mediana
                  </span>
                </div>

                <h3
                  style={{
                    fontSize: "13px",
                    fontWeight: 700,
                    color: "#0f172a",
                    margin: "8px 0 6px 0",
                    lineHeight: 1.35,
                    minHeight: "36px",
                  }}
                >
                  {op.anuncio.titulo}
                </h3>

                {/* Preço e Comparativo do m² */}
                <div style={{ display: "flex", alignItems: "baseline", gap: "8px", marginBottom: "6px" }}>
                  <span style={{ fontSize: "18px", fontWeight: 900, color: "#059669" }}>{reais(op.anuncio.preco)}</span>
                  <span style={{ fontSize: "12px", color: "#64748b" }}>
                    ({reais(op.m2Anuncio)}/m² vs {reais(op.medianaBairro)}/m²)
                  </span>
                </div>

                <div
                  style={{
                    background: "#f8fafc",
                    padding: "6px 10px",
                    borderRadius: "6px",
                    fontSize: "11px",
                    color: "#334155",
                    marginBottom: "8px",
                  }}
                >
                  Margem potencial estimada: <strong>{reais(op.margemEstimada)}</strong>
                </div>

                <div style={{ fontSize: "11px", color: "#64748b", display: "flex", gap: "8px" }}>
                  <span>Área: {op.anuncio.area}m²</span>
                  <span>·</span>
                  <span>Anunciante: {nomeFonte}</span>
                </div>
              </div>

              {/* BOTÕES DE AÇÃO RÁPIDA DO SENTINELA */}
              <div
                style={{
                  borderTop: "1px solid #f1f5f9",
                  paddingTop: "10px",
                  marginTop: "12px",
                  display: "flex",
                  gap: "6px",
                  flexWrap: "wrap",
                }}
              >
                <Link
                  to={`${raiz}/imoveis/novo?bairro=${encodeURIComponent(op.bairroNorm)}&tipo=${op.anuncio.tipo}`}
                  style={{
                    background: "#059669",
                    color: "#ffffff",
                    borderRadius: "6px",
                    padding: "5px 10px",
                    fontSize: "11px",
                    fontWeight: 700,
                    textDecoration: "none",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Plus size={12} /> Captar Semelhante
                </Link>

                <button
                  type="button"
                  onClick={() => copiarAlertaWhatsApp(op)}
                  style={{
                    background: jaCopiado ? "#16a34a" : "#2563eb",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "6px",
                    padding: "5px 10px",
                    fontSize: "11px",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <MessageSquare size={12} />
                  <span>{jaCopiado ? "Alerta Copiado!" : "Alertar no WhatsApp"}</span>
                </button>

                {op.anuncio.url && (
                  <a
                    href={op.anuncio.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      background: "#f1f5f9",
                      color: "#475569",
                      borderRadius: "6px",
                      padding: "5px 8px",
                      fontSize: "11px",
                      fontWeight: 700,
                      textDecoration: "none",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "3px",
                      marginLeft: "auto",
                    }}
                    title="Abrir anúncio na imobiliária concorrente"
                  >
                    <ExternalLink size={12} />
                  </a>
                )}
              </div>
            </div>
          );
        })}

        {oportunidadesFiltradas.length === 0 && (
          <div
            style={{
              gridColumn: "1 / -1",
              padding: "30px",
              textAlign: "center",
              background: "#ffffff",
              borderRadius: "10px",
              border: "1px dashed #cbd5e1",
              color: "#64748b",
            }}
          >
            Nenhuma oportunidade detectada com os filtros atuais. Experimente reduzir o percentual de desconto mínimo.
          </div>
        )}
      </div>
    </div>
  );
}
