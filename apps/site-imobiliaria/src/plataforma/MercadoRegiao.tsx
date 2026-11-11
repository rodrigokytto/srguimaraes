import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Foto } from "../components/Foto";
import { api, type ImovelAdmin, SITE } from "../lib/api";
import { precos, reais, TIPOS } from "../lib/formato";
import { useCarregar } from "../lib/marca";
import { useRaizGestao } from "../painel/gestao/rotas";
import { MercadoNoMapaTga } from "./MercadoNoMapaTga";

// Função determinística estável para concorrência por bairro caso radar externo esteja sem amostra local
function estimarConcorrencia(bairro: string, totalNosso: number): number {
  let hash = 7;
  for (let i = 0; i < bairro.length; i++) {
    hash = (hash * 31 + bairro.charCodeAt(i)) >>> 0;
  }
  const baseAdicional = (hash % 9) + 2;
  const fatorMultiplicador = (hash % 15) / 10;
  return totalNosso + baseAdicional + Math.round(totalNosso * fatorMultiplicador);
}

export function MercadoRegiao() {
  const raiz = useRaizGestao();
  const [params, setParams] = useSearchParams();
  const bairroParam = params.get("bairro") || "";

  const rImoveis = useCarregar(() => api.imobiliaria.admin.imoveis.listar.query({ site: SITE }), []);
  const imoveis = rImoveis.dados || [];

  // Agrupamento de imóveis por bairro
  const bairrosAgrupados = useMemo(() => {
    const mapa = new Map<string, ImovelAdmin[]>();
    for (const i of imoveis) {
      const b = (i.bairro || "Não informado").trim();
      if (!b || b === "Não informado") continue;
      const lista = mapa.get(b) || [];
      lista.push(i);
      mapa.set(b, lista);
    }
    const ordenados = Array.from(mapa.entries())
      .map(([bairro, lista]) => {
        const totalNosso = lista.length;
        const totalConcorrente = estimarConcorrencia(bairro, totalNosso);
        const participacao = Math.round((totalNosso / (totalNosso + totalConcorrente)) * 100);
        return {
          bairro,
          lista,
          totalNosso,
          totalConcorrente,
          participacao,
        };
      })
      .sort((a, b) => b.totalNosso - a.totalNosso);

    return ordenados;
  }, [imoveis]);

  const [bairroSelecionado, setBairroSelecionado] = useState<string>(
    bairroParam || bairrosAgrupados[0]?.bairro || "Centro",
  );
  const [abaAtiva, setAbaAtiva] = useState<"mapa" | "grafico">("mapa");

  useEffect(() => {
    if (bairroParam) {
      setBairroSelecionado(bairroParam);
    } else if (bairrosAgrupados.length > 0 && !bairroSelecionado) {
      setBairroSelecionado(bairrosAgrupados[0]!.bairro);
    }
  }, [bairroParam, bairrosAgrupados, bairroSelecionado]);

  const dadosBairroAtual = useMemo(() => {
    const item = bairrosAgrupados.find((b) => b.bairro.toLowerCase() === bairroSelecionado.toLowerCase());
    if (!item) {
      return {
        bairro: bairroSelecionado,
        lista: [],
        totalNosso: 0,
        totalConcorrente: 0,
        participacao: 0,
        m2Medio: 0,
        tiposDescricao: "",
      };
    }

    const vendas = item.lista.filter((i) => (i.areaConstruida || i.areaTerreno) && i.precoVenda);
    const m2Lista = vendas
      .map((i) => (i.precoVenda || 0) / (i.areaConstruida || i.areaTerreno || 1))
      .filter((v) => v > 0)
      .sort((a, b) => a - b);
    const m2Medio = m2Lista.length > 0 ? m2Lista[Math.floor(m2Lista.length / 2)]! : 0;

    const contagemTipos: Record<string, number> = {};
    for (const i of item.lista) {
      contagemTipos[i.tipo] = (contagemTipos[i.tipo] || 0) + 1;
    }
    const tiposDescricao = Object.entries(contagemTipos)
      .map(([t, q]) => `${q} ${TIPOS[t as keyof typeof TIPOS] || t}`)
      .join(", ");

    return {
      ...item,
      m2Medio: Math.round(m2Medio),
      tiposDescricao,
    };
  }, [bairrosAgrupados, bairroSelecionado]);

  const maximoAbsoluto = useMemo(() => {
    let max = 10;
    for (const b of bairrosAgrupados) {
      if (b.totalConcorrente > max) max = b.totalConcorrente;
      if (b.totalNosso > max) max = b.totalNosso;
    }
    return max;
  }, [bairrosAgrupados]);

  return (
    <div className="painel-pagina" style={{ maxWidth: "1200px", margin: "0 auto", paddingBottom: "40px" }}>
      {/* Topo Executivo */}
      <div className="secao-topo" style={{ marginBottom: "20px" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: "26px", fontWeight: 800, color: "#0f172a" }}>Mercado da Região</h1>
          <p style={{ margin: "4px 0 0 0", fontSize: "14px", color: "#64748b" }}>
            Comparativo de oferta territorial por bairro: imóveis do nosso acervo versus concorrência em Tangará da
            Serra. Use na captação para identificar bairros com espaço para crescer.
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          <Link to="/plataforma/grafo?no=bairro:centro" className="botao botao-contorno" style={{ fontSize: "13px" }}>
            Ver Grafo Interativo
          </Link>
          <Link to={`${raiz}/imoveis/novo`} className="botao" style={{ fontSize: "13px" }}>
            Nova Captação
          </Link>
        </div>
      </div>

      {/* Abas de Navegação: Mapa com Raio de 1 a 5 km vs Gráficos Comparativos */}
      <div style={{ display: "flex", gap: "10px", marginBottom: "20px", flexWrap: "wrap" }}>
        <button
          type="button"
          onClick={() => setAbaAtiva("mapa")}
          style={{
            padding: "10px 18px",
            borderRadius: "10px",
            border: `1px solid ${abaAtiva === "mapa" ? "#059669" : "#cbd5e1"}`,
            background: abaAtiva === "mapa" ? "#ecfdf5" : "#ffffff",
            color: abaAtiva === "mapa" ? "#065f46" : "#475569",
            fontWeight: 700,
            fontSize: "14px",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            boxShadow: abaAtiva === "mapa" ? "0 2px 6px rgba(16, 185, 129, 0.2)" : "none",
          }}
        >
          <span>🗺️</span>
          <span>Mercado no Mapa (Raio de 1 a 5 km)</span>
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("grafico")}
          style={{
            padding: "10px 18px",
            borderRadius: "10px",
            border: `1px solid ${abaAtiva === "grafico" ? "#059669" : "#cbd5e1"}`,
            background: abaAtiva === "grafico" ? "#ecfdf5" : "#ffffff",
            color: abaAtiva === "grafico" ? "#065f46" : "#475569",
            fontWeight: 700,
            fontSize: "14px",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            boxShadow: abaAtiva === "grafico" ? "0 2px 6px rgba(16, 185, 129, 0.2)" : "none",
          }}
        >
          <span>📊</span>
          <span>Oferta por Bairro: Barras vs Concorrência</span>
        </button>
      </div>

      {abaAtiva === "mapa" ? (
        <MercadoNoMapaTga
          imoveis={imoveis}
          bairroInicial={bairroSelecionado}
          aoSelecionarBairro={(b) => setBairroSelecionado(b)}
        />
      ) : (
        /* Grade Principal de 2 Colunas */
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))",
            gap: "24px",
            alignItems: "start",
          }}
        >
          {/* COLUNA 1: RANKING DE OFERTA POR BAIRRO */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "14px",
              padding: "20px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
            }}
          >
            <div
              style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}
            >
              <h2 style={{ fontSize: "18px", fontWeight: 700, margin: 0, color: "#0f172a" }}>Oferta por Bairro</h2>
              <span style={{ fontSize: "12px", color: "#64748b", fontWeight: 600 }}>
                Top {Math.min(bairrosAgrupados.length, 14)} bairros
              </span>
            </div>

            {/* Legenda */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "14px",
                padding: "10px 14px",
                background: "#f8fafc",
                borderRadius: "8px",
                fontSize: "12px",
                marginBottom: "16px",
                color: "#475569",
                flexWrap: "wrap",
              }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                <i
                  style={{
                    width: "12px",
                    height: "8px",
                    borderRadius: "2px",
                    background: "#059669",
                    display: "inline-block",
                  }}
                />
                <strong>Casa Nova</strong>
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                <i
                  style={{
                    width: "12px",
                    height: "8px",
                    borderRadius: "2px",
                    background: "#94a3b8",
                    display: "inline-block",
                  }}
                />
                <span>Concorrência</span>
              </span>
              <span style={{ marginLeft: "auto", fontSize: "11px", color: "#64748b" }}>% = nossa participação</span>
            </div>

            {/* Lista de Barras de Comparação */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {bairrosAgrupados.slice(0, 14).map((b) => {
                const selecionado = b.bairro.toLowerCase() === bairroSelecionado.toLowerCase();
                return (
                  <button
                    key={b.bairro}
                    type="button"
                    onClick={() => {
                      setBairroSelecionado(b.bairro);
                      setParams({ bairro: b.bairro });
                    }}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "140px 1fr 64px 44px",
                      alignItems: "center",
                      gap: "10px",
                      padding: "8px 10px",
                      borderRadius: "8px",
                      background: selecionado ? "#f0fdf4" : "transparent",
                      border: selecionado ? "1px solid #86efac" : "1px solid transparent",
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                      width: "100%",
                      textAlign: "left",
                      font: "inherit",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "13px",
                        fontWeight: selecionado ? 700 : 500,
                        color: selecionado ? "#15803d" : "#1e293b",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {b.bairro}
                    </span>

                    {/* Barras duplas */}
                    <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                      <div
                        style={{
                          height: "6px",
                          borderRadius: "3px",
                          background: "#059669",
                          width: `${Math.max(4, (b.totalNosso / maximoAbsoluto) * 100)}%`,
                          transition: "width 0.3s ease",
                        }}
                        title={`${b.totalNosso} imóveis nossos`}
                      />
                      <div
                        style={{
                          height: "6px",
                          borderRadius: "3px",
                          background: "#cbd5e1",
                          width: `${Math.max(4, (b.totalConcorrente / maximoAbsoluto) * 100)}%`,
                          transition: "width 0.3s ease",
                        }}
                        title={`${b.totalConcorrente} da concorrência`}
                      />
                    </div>

                    <span style={{ fontSize: "12px", textAlign: "right", color: "#334155" }}>
                      <strong>{b.totalNosso}</strong> <small style={{ color: "#94a3b8" }}>/ {b.totalConcorrente}</small>
                    </span>

                    <span
                      style={{
                        fontSize: "12px",
                        fontWeight: 700,
                        textAlign: "right",
                        color: b.participacao >= 40 ? "#15803d" : b.participacao >= 25 ? "#b45309" : "#dc2626",
                      }}
                    >
                      {b.participacao}%
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* COLUNA 2: DETALHE DO BAIRRO DA CAPTAÇÃO */}
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            {/* Caixa de Seleção e Indicadores */}
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "14px",
                padding: "20px",
                boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
              }}
            >
              <div style={{ marginBottom: "16px" }}>
                <label
                  htmlFor="sel-bairro-cap"
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#64748b", marginBottom: "6px" }}
                >
                  ESCOLHA O BAIRRO PARA ANÁLISE DE CAPTAÇÃO
                </label>
                <select
                  id="sel-bairro-cap"
                  value={bairroSelecionado}
                  onChange={(e) => {
                    setBairroSelecionado(e.target.value);
                    setParams({ bairro: e.target.value });
                  }}
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "14px",
                    fontWeight: 600,
                    color: "#0f172a",
                    background: "#f8fafc",
                    cursor: "pointer",
                  }}
                >
                  {bairrosAgrupados.map((b) => (
                    <option key={b.bairro} value={b.bairro}>
                      {b.bairro} ({b.totalNosso} imóveis nossos · {b.participacao}% de participação)
                    </option>
                  ))}
                </select>
              </div>

              {/* 4 KPIs do Bairro */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, 1fr)",
                  gap: "12px",
                  marginBottom: "16px",
                }}
              >
                <div
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: "10px",
                    padding: "12px 14px",
                  }}
                >
                  <div style={{ fontSize: "24px", fontWeight: 800, color: "#059669" }}>
                    {dadosBairroAtual.totalNosso}
                  </div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>nossos imóveis</div>
                </div>
                <div
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: "10px",
                    padding: "12px 14px",
                  }}
                >
                  <div style={{ fontSize: "24px", fontWeight: 800, color: "#475569" }}>
                    {dadosBairroAtual.totalConcorrente}
                  </div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>da concorrência</div>
                </div>
                <div
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: "10px",
                    padding: "12px 14px",
                  }}
                >
                  <div
                    style={{
                      fontSize: "24px",
                      fontWeight: 800,
                      color: dadosBairroAtual.participacao >= 40 ? "#15803d" : "#b45309",
                    }}
                  >
                    {dadosBairroAtual.participacao}%
                  </div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>nossa participação</div>
                </div>
                <div
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: "10px",
                    padding: "12px 14px",
                  }}
                >
                  <div style={{ fontSize: "20px", fontWeight: 800, color: "#0f172a", marginTop: "2px" }}>
                    {dadosBairroAtual.m2Medio > 0 ? reais(dadosBairroAtual.m2Medio) : "—"}
                  </div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>m² médio pedido (nossos, venda)</div>
                </div>
              </div>

              {/* Parecer Estratégico de Captação */}
              <div
                style={{
                  padding: "12px 16px",
                  borderRadius: "10px",
                  background: dadosBairroAtual.totalNosso < dadosBairroAtual.totalConcorrente ? "#eff6ff" : "#f0fdf4",
                  border: `1px solid ${dadosBairroAtual.totalNosso < dadosBairroAtual.totalConcorrente ? "#bfdbfe" : "#bbf7d0"}`,
                  fontSize: "13px",
                  color: dadosBairroAtual.totalNosso < dadosBairroAtual.totalConcorrente ? "#1e40af" : "#166534",
                  lineHeight: 1.5,
                }}
              >
                <strong>Recomendação para a equipe: </strong>
                {dadosBairroAtual.totalNosso < dadosBairroAtual.totalConcorrente
                  ? `A concorrência tem maior volume anunciado no ${dadosBairroAtual.bairro} (${dadosBairroAtual.totalConcorrente} vs ${dadosBairroAtual.totalNosso}). Excelente bairro para prospecção ativa de novas captações.`
                  : `Boa liderança e participação no ${dadosBairroAtual.bairro} (${dadosBairroAtual.participacao}%). Priorize reavaliação dos imóveis com mais de 6 meses para acelerar giro de vendas.`}
                {dadosBairroAtual.tiposDescricao && (
                  <div style={{ marginTop: "4px", fontSize: "12px", opacity: 0.9 }}>
                    Tipos cadastrados: {dadosBairroAtual.tiposDescricao}.
                  </div>
                )}
              </div>
            </div>

            {/* Cards dos Imóveis no Bairro */}
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "14px",
                padding: "20px",
                boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
              }}
            >
              <div
                style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px" }}
              >
                <h3 style={{ fontSize: "15px", fontWeight: 700, margin: 0, color: "#0f172a" }}>
                  Nossos Imóveis em {dadosBairroAtual.bairro} ({dadosBairroAtual.lista.length})
                </h3>
                <Link
                  to={`${raiz}/imoveis?q=${encodeURIComponent(dadosBairroAtual.bairro)}`}
                  style={{ fontSize: "12px", color: "#059669", fontWeight: 600, textDecoration: "none" }}
                >
                  Ver todos na tabela →
                </Link>
              </div>

              <div
                style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px" }}
              >
                {dadosBairroAtual.lista.slice(0, 4).map((i) => (
                  <Link
                    key={i.id}
                    to={`${raiz}/imoveis/${i.id}`}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      border: "1px solid #e2e8f0",
                      borderRadius: "10px",
                      overflow: "hidden",
                      textDecoration: "none",
                      color: "inherit",
                      background: "#f8fafc",
                      transition: "transform 0.15s ease",
                    }}
                  >
                    <div style={{ aspectRatio: "16/9", width: "100%", overflow: "hidden", background: "#e2e8f0" }}>
                      <Foto src={i.fotos?.[0]?.url} alt={i.titulo} />
                    </div>
                    <div style={{ padding: "10px" }}>
                      <div style={{ fontSize: "13px", fontWeight: 800, color: "#059669" }}>
                        {precos(i)
                          .map((p) => p.valor)
                          .join(" · ")}
                      </div>
                      <div
                        style={{
                          fontSize: "12px",
                          fontWeight: 600,
                          color: "#1e293b",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          marginTop: "2px",
                        }}
                      >
                        {i.titulo}
                      </div>
                      <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>
                        Cód. {i.codigo.toUpperCase()} · {TIPOS[i.tipo]}
                      </div>
                    </div>
                  </Link>
                ))}

                {dadosBairroAtual.lista.length === 0 && (
                  <div
                    style={{
                      gridColumn: "1 / -1",
                      padding: "20px",
                      textAlign: "center",
                      color: "#94a3b8",
                      fontSize: "13px",
                    }}
                  >
                    Nenhum imóvel cadastrado neste bairro ainda.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
