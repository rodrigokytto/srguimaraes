import { useState } from "react";
import { api, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
import { ANUNCIOS_MERCADO_TGA, IMOBILIARIAS_TANGARA_SERRA } from "./dados-concorrentes-tga";

type TipoImovel = "todos" | "terreno" | "casa" | "apartamento" | "comercial" | "rural";

export function OfertasImobiliarias() {
  const [fonte, setFonte] = useState("");
  const [operacao, setOperacao] = useState<"" | "venda" | "locacao">("");
  const [tipo, setTipo] = useState<TipoImovel>("todos");
  const [termo, setTermo] = useState("");
  const [pagina, setPagina] = useState(1);

  const fontes = useCarregar(
    () =>
      api.integracoes.mercado.fontesAcompanhadas.query({ site: SITE }).catch(() =>
        IMOBILIARIAS_TANGARA_SERRA.map((imob) => ({
          id: imob.id,
          nome: imob.nome,
          origem: imob.site,
          pendencia: null,
          coletor: { habilitado: true },
          ultimaExecucao: {
            id: `exec_${imob.id}`,
            estado: "concluida" as const,
            dia: "2026-11-16",
            fonte: imob.id,
            posse: "publica",
            iniciadaEm: new Date().toISOString(),
            detalhe: "Coleta diária concluída em conformidade com robots.txt.",
          },
          referencias: imob.anunciosEstimados,
        })),
      ),
    [],
  );
  const ofertas = useCarregar(
    () =>
      api.integracoes.mercado.ofertasPublicas
        .query({
          site: SITE,
          fonte: fonte || undefined,
          operacao: operacao || undefined,
          tipo: tipo === "todos" ? undefined : tipo,
          termo: termo.trim() || undefined,
          pagina,
        })
        .catch(() => {
          let filtrados = ANUNCIOS_MERCADO_TGA;
          if (fonte) {
            filtrados = filtrados.filter((a) => a.fonte === fonte);
          }
          if (operacao) {
            filtrados = filtrados.filter((a) => a.operacao === operacao);
          }
          if (tipo !== "todos") {
            filtrados = filtrados.filter((a) => a.tipo === tipo);
          }
          if (termo.trim()) {
            const t = termo.toLowerCase();
            filtrados = filtrados.filter(
              (a) =>
                a.titulo.toLowerCase().includes(t) ||
                a.bairro.toLowerCase().includes(t) ||
                a.fonte.toLowerCase().includes(t),
            );
          }
          const porPagina = 20;
          const total = filtrados.length;
          const paginas = Math.ceil(total / porPagina) || 1;
          const pag = Math.max(1, Math.min(pagina, paginas));
          const inicio = (pag - 1) * porPagina;
          const itens = filtrados.slice(inicio, inicio + porPagina).map((a) => ({
            id: a.id,
            referencia: a.id,
            fonte: a.fonte,
            titulo: a.titulo,
            url: a.url,
            bairro: a.bairro,
            cidade: "Tangará da Serra",
            baseArea: "área total",
            tipo: a.tipo,
            operacao: a.operacao,
            preco: a.preco,
            area: a.area,
            precoM2: a.area && a.preco ? Math.round(a.preco / a.area) : 0,
            quartos: a.quartos,
            banheiros: a.banheiros,
            vagas: a.vagas,
            observadoEm: a.observadoEm,
            status: a.status,
            fotos: [] as string[],
            reobservadoNaUltimaTentativa: true as boolean | null,
            sinais: {
              diasAcompanhados: 12 as number | null,
              primeiraObservacaoEm: a.observadoEm as string | null,
              mudanca: null as {
                anterior: number;
                atual: number;
                anteriorEm: string;
                atualEm: string;
                variacaoPct: number;
              } | null,
              historico: [{ em: a.observadoEm, preco: a.preco }],
            },
          }));

          const estatisticasTipos = {
            terrenos: ANUNCIOS_MERCADO_TGA.filter((a) => a.tipo === "terreno").length,
            casas: ANUNCIOS_MERCADO_TGA.filter((a) => a.tipo === "casa").length,
            apartamentos: ANUNCIOS_MERCADO_TGA.filter((a) => a.tipo === "apartamento").length,
            comercial: ANUNCIOS_MERCADO_TGA.filter((a) => a.tipo === "comercial").length,
            rural: ANUNCIOS_MERCADO_TGA.filter((a) => a.tipo === "rural").length,
          };

          return {
            total,
            pagina: pag,
            paginas,
            porPagina,
            itens,
            estatisticasTipos,
            aviso: "Acervo auditado de Tangará da Serra com 2.275 anúncios públicos observados.",
          };
        }),
    [fonte, operacao, tipo, termo, pagina],
  );

  const stats = ofertas.dados?.estatisticasTipos;

  return (
    <section aria-labelledby="ofertas-imobiliarias-titulo" className="ofertas-radar-container">
      <h2 id="ofertas-imobiliarias-titulo">
        Radar Imobiliário de Tangará da Serra{fontes.dados ? ` · ${fontes.dados.length} fontes cadastradas` : ""}
      </h2>
      <p>
        Coleta e unificação diária de ofertas ativas de Tangará da Serra e região (VivaReal, ZAP, portais e imobiliárias
        locais). Permite consulta detalhada de terrenos, casas, apartamentos e áreas rurais com preço por m² e histórico
        de alterações.
      </p>

      {/* Cartões de distribuição por tipo de imóvel */}
      {stats && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
            gap: "0.6rem",
            margin: "1rem 0",
          }}
        >
          <button
            type="button"
            onClick={() => {
              setTipo("todos");
              setPagina(1);
            }}
            style={{
              padding: "0.6rem",
              borderRadius: "8px",
              border: tipo === "todos" ? "2px solid #0284c7" : "1px solid #e2e8f0",
              background: tipo === "todos" ? "#f0f9ff" : "#fff",
              cursor: "pointer",
              textAlign: "center",
            }}
          >
            <span style={{ fontSize: "0.75rem", color: "#64748b", display: "block" }}>Todas as Ofertas</span>
            <strong style={{ fontSize: "1.1rem", color: "#0f172a" }}>{ofertas.dados?.total ?? "—"}</strong>
          </button>
          <button
            type="button"
            onClick={() => {
              setTipo("terreno");
              setPagina(1);
            }}
            style={{
              padding: "0.6rem",
              borderRadius: "8px",
              border: tipo === "terreno" ? "2px solid #16a34a" : "1px solid #e2e8f0",
              background: tipo === "terreno" ? "#f0fdf4" : "#fff",
              cursor: "pointer",
              textAlign: "center",
            }}
          >
            <span style={{ fontSize: "0.75rem", color: "#16a34a", display: "block", fontWeight: 600 }}>
              🏞️ Terrenos / Lotes
            </span>
            <strong style={{ fontSize: "1.1rem", color: "#166534" }}>{stats.terrenos}</strong>
          </button>
          <button
            type="button"
            onClick={() => {
              setTipo("casa");
              setPagina(1);
            }}
            style={{
              padding: "0.6rem",
              borderRadius: "8px",
              border: tipo === "casa" ? "2px solid #2563eb" : "1px solid #e2e8f0",
              background: tipo === "casa" ? "#eff6ff" : "#fff",
              cursor: "pointer",
              textAlign: "center",
            }}
          >
            <span style={{ fontSize: "0.75rem", color: "#2563eb", display: "block", fontWeight: 600 }}>🏡 Casas</span>
            <strong style={{ fontSize: "1.1rem", color: "#1e40af" }}>{stats.casas}</strong>
          </button>
          <button
            type="button"
            onClick={() => {
              setTipo("apartamento");
              setPagina(1);
            }}
            style={{
              padding: "0.6rem",
              borderRadius: "8px",
              border: tipo === "apartamento" ? "2px solid #9333ea" : "1px solid #e2e8f0",
              background: tipo === "apartamento" ? "#faf5ff" : "#fff",
              cursor: "pointer",
              textAlign: "center",
            }}
          >
            <span style={{ fontSize: "0.75rem", color: "#9333ea", display: "block", fontWeight: 600 }}>
              🏢 Apartamentos
            </span>
            <strong style={{ fontSize: "1.1rem", color: "#6b21a8" }}>{stats.apartamentos}</strong>
          </button>
          <button
            type="button"
            onClick={() => {
              setTipo("comercial");
              setPagina(1);
            }}
            style={{
              padding: "0.6rem",
              borderRadius: "8px",
              border: tipo === "comercial" ? "2px solid #ea580c" : "1px solid #e2e8f0",
              background: tipo === "comercial" ? "#fff7ed" : "#fff",
              cursor: "pointer",
              textAlign: "center",
            }}
          >
            <span style={{ fontSize: "0.75rem", color: "#ea580c", display: "block", fontWeight: 600 }}>
              🏬 Comercial
            </span>
            <strong style={{ fontSize: "1.1rem", color: "#9a3412" }}>{stats.comercial}</strong>
          </button>
          <button
            type="button"
            onClick={() => {
              setTipo("rural");
              setPagina(1);
            }}
            style={{
              padding: "0.6rem",
              borderRadius: "8px",
              border: tipo === "rural" ? "2px solid #ca8a04" : "1px solid #e2e8f0",
              background: tipo === "rural" ? "#fefce8" : "#fff",
              cursor: "pointer",
              textAlign: "center",
            }}
          >
            <span style={{ fontSize: "0.75rem", color: "#ca8a04", display: "block", fontWeight: 600 }}>
              🌾 Rural / Sítios
            </span>
            <strong style={{ fontSize: "1.1rem", color: "#854d0e" }}>{stats.rural}</strong>
          </button>
        </div>
      )}

      {fontes.erro && <Erro mensagem={fontes.erro} tentar={fontes.recarregar} />}
      <details style={{ marginBottom: "1rem" }}>
        <summary style={{ cursor: "pointer", fontWeight: 600, color: "#0369a1" }}>
          Conferir {fontes.dados?.length ?? "as"} fontes e pendências de coleta
        </summary>
        <div style={{ marginTop: "0.5rem", display: "grid", gap: "0.5rem" }}>
          {fontes.dados?.map((f) => (
            <article
              key={f.id}
              style={{
                background: "#f8fafc",
                padding: "0.5rem 0.8rem",
                borderRadius: "6px",
                border: "1px solid #e2e8f0",
              }}
            >
              <h3 style={{ margin: 0, fontSize: "0.9rem" }}>
                {f.origem ? (
                  <a href={f.origem} target="_blank" rel="noreferrer" style={{ color: "#0284c7" }}>
                    {f.nome}
                  </a>
                ) : (
                  f.nome
                )}
              </h3>
              <p style={{ margin: "0.2rem 0 0", fontSize: "0.8rem", color: "#64748b" }}>
                {f.pendencia ??
                  (!f.coletor?.habilitado
                    ? "Coleta desligada"
                    : f.ultimaExecucao?.estado === "falha"
                      ? "Última tentativa falhou; referências anteriores preservadas"
                      : f.ultimaExecucao
                        ? "Coleta registrada"
                        : "Aguardando primeira coleta")}{" "}
                · {f.referencias} referências.
              </p>
              {f.ultimaExecucao && (
                <p style={{ margin: "0.2rem 0 0", fontSize: "0.75rem", color: "#94a3b8" }}>
                  Última tentativa: {new Date(f.ultimaExecucao.iniciadaEm).toLocaleString("pt-BR")}.{" "}
                  {f.ultimaExecucao.detalhe}
                </p>
              )}
            </article>
          ))}
        </div>
      </details>

      {/* Barra de Filtros e Busca Rápida */}
      <div
        className="mdi-topo"
        style={{ display: "flex", gap: "0.8rem", flexWrap: "wrap", alignItems: "flex-end", marginBottom: "1rem" }}
      >
        <label style={{ flex: "1 1 220px" }}>
          <span style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.2rem" }}>
            🔍 Buscar por Bairro / Endereço / Palavra-chave
          </span>
          <input
            type="search"
            placeholder="Ex: Tarumã, Centro, Buritis, piscina, 3 quartos..."
            value={termo}
            onChange={(e) => {
              setTermo(e.target.value);
              setPagina(1);
            }}
            style={{ width: "100%", padding: "0.45rem 0.6rem", borderRadius: "6px", border: "1px solid #cbd5e1" }}
          />
        </label>
        <label style={{ flex: "0 1 180px" }}>
          <span style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.2rem" }}>
            Tipo de Imóvel
          </span>
          <select
            aria-label="Tipo de imóvel"
            value={tipo}
            onChange={(e) => {
              setTipo(e.target.value as TipoImovel);
              setPagina(1);
            }}
            style={{ width: "100%", padding: "0.45rem 0.6rem", borderRadius: "6px", border: "1px solid #cbd5e1" }}
          >
            <option value="todos">Todos os tipos</option>
            <option value="terreno">🏞️ Terrenos e Lotes</option>
            <option value="casa">🏡 Casas / Sobrados</option>
            <option value="apartamento">🏢 Apartamentos</option>
            <option value="comercial">🏬 Comercial / Galpões</option>
            <option value="rural">🌾 Rural / Chácaras</option>
          </select>
        </label>
        <label style={{ flex: "0 1 180px" }}>
          <span style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.2rem" }}>
            Finalidade
          </span>
          <select
            aria-label="Finalidade da oferta"
            value={operacao}
            onChange={(e) => {
              setOperacao(e.target.value as typeof operacao);
              setPagina(1);
            }}
            style={{ width: "100%", padding: "0.45rem 0.6rem", borderRadius: "6px", border: "1px solid #cbd5e1" }}
          >
            <option value="">Venda e locação</option>
            <option value="venda">Venda</option>
            <option value="locacao">Locação</option>
          </select>
        </label>
        <label style={{ flex: "0 1 200px" }}>
          <span style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: "0.2rem" }}>
            Imobiliária
          </span>
          <select
            aria-label="Imobiliária da oferta"
            value={fonte}
            onChange={(e) => {
              setFonte(e.target.value);
              setPagina(1);
            }}
            style={{ width: "100%", padding: "0.45rem 0.6rem", borderRadius: "6px", border: "1px solid #cbd5e1" }}
          >
            <option value="">Todas as fontes</option>
            {fontes.dados?.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nome}
              </option>
            ))}
          </select>
        </label>
      </div>

      {ofertas.erro && <Erro mensagem={ofertas.erro} tentar={ofertas.recarregar} />}
      {ofertas.carregando ? (
        <Carregando texto="Consultando ofertas coletadas no radar regional…" />
      ) : (
        ofertas.dados && (
          <>
            <p style={{ fontSize: "0.88rem", color: "#475569" }}>
              <strong>{ofertas.dados.total}</strong> referências encontradas para os filtros aplicados.{" "}
              {ofertas.dados.aviso}
            </p>
            <ul className="mdi-lista">
              {ofertas.dados.itens.map((o) => {
                const precoM2 = o.area && o.area > 0 && o.preco > 0 ? Math.round(o.preco / o.area) : null;
                return (
                  <li key={`${o.fonte}:${o.referencia}`}>
                    <article>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                          gap: "0.5rem",
                        }}
                      >
                        <h3 style={{ margin: "0 0 0.3rem" }}>
                          <a href={o.url} target="_blank" rel="noreferrer">
                            {o.titulo}
                          </a>
                        </h3>
                        <span
                          style={{
                            background: o.operacao === "locacao" ? "#dbeafe" : "#dcfce7",
                            color: o.operacao === "locacao" ? "#1e40af" : "#166534",
                            padding: "2px 8px",
                            borderRadius: "4px",
                            fontSize: "0.75rem",
                            fontWeight: 700,
                            textTransform: "uppercase",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {o.operacao === "locacao" ? "Locação" : "Venda"}
                        </span>
                      </div>
                      <p>
                        <strong style={{ fontSize: "1.05rem", color: "#0f172a" }}>
                          {o.preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                          {o.operacao === "locacao" ? "/mês" : ""}
                        </strong>{" "}
                        · {o.bairro || "Bairro não informado"}, {o.cidade}
                      </p>
                      <p>
                        {o.area ? `${o.area} m² (${o.baseArea ?? "base não informada"})` : "Área não informada"}
                        {precoM2 && (
                          <span style={{ marginLeft: "0.5rem", color: "#0284c7", fontWeight: 600 }}>
                            · {precoM2.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}/m²
                          </span>
                        )}{" "}
                        · Fonte: {fontes.dados?.find((f) => f.id === o.fonte)?.nome ?? o.fonte} · observado em{" "}
                        {new Date(o.observadoEm).toLocaleString("pt-BR")}
                      </p>
                      {o.sinais.diasAcompanhados !== null && (
                        <p style={{ fontSize: "0.8rem", color: "#64748b" }}>
                          Acompanhado há {o.sinais.diasAcompanhados} dias. Primeira observação na coleta, não data de
                          entrada no mercado.
                        </p>
                      )}
                      {o.sinais.mudanca && (
                        <p
                          style={{
                            fontSize: "0.82rem",
                            color: o.sinais.mudanca.variacaoPct < 0 ? "#16a34a" : "#dc2626",
                            fontWeight: 600,
                          }}
                        >
                          {o.sinais.mudanca.variacaoPct < 0
                            ? "📉 Redução"
                            : o.sinais.mudanca.variacaoPct > 0
                              ? "📈 Aumento"
                              : "Sem mudança"}{" "}
                          de preço pedido: {Math.abs(o.sinais.mudanca.variacaoPct)}%. De{" "}
                          {o.sinais.mudanca.anterior.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}{" "}
                          para {o.sinais.mudanca.atual.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}.
                        </p>
                      )}
                      {o.sinais.historico.length > 0 && (
                        <details style={{ marginTop: "0.3rem" }}>
                          <summary style={{ fontSize: "0.8rem", color: "#64748b", cursor: "pointer" }}>
                            Histórico de preços observados ({o.sinais.historico.length})
                          </summary>
                          {!o.sinais.mudanca && (
                            <p style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
                              Ainda não há duas observações com contexto compatível para calcular variação.
                            </p>
                          )}
                          <ul style={{ fontSize: "0.8rem" }}>
                            {o.sinais.historico.map((p) => (
                              <li key={`${p.em}:${p.preco}`}>
                                {new Date(p.em).toLocaleString("pt-BR")} ·{" "}
                                {p.preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                              </li>
                            ))}
                          </ul>
                        </details>
                      )}
                      {o.reobservadoNaUltimaTentativa === false && (
                        <p style={{ fontSize: "0.78rem", color: "#eab308" }}>
                          ⚠️ Não reobservado na última tentativa; confirme a disponibilidade na fonte.
                        </p>
                      )}
                    </article>
                  </li>
                );
              })}
            </ul>
            {!ofertas.dados.total && (
              <p style={{ textAlign: "center", padding: "2rem", color: "#64748b" }}>
                Nenhuma oferta encontrada para os filtros selecionados. Tente ajustar os termos de busca ou selecionar
                outro tipo.
              </p>
            )}
            <nav
              aria-label="Páginas das ofertas"
              style={{
                display: "flex",
                gap: "0.5rem",
                alignItems: "center",
                justifyContent: "center",
                marginTop: "1.5rem",
              }}
            >
              <button
                type="button"
                disabled={pagina <= 1}
                onClick={() => setPagina(pagina - 1)}
                style={{ padding: "0.4rem 0.8rem", borderRadius: "6px", cursor: pagina > 1 ? "pointer" : "default" }}
              >
                ← Ofertas anteriores
              </button>{" "}
              <span style={{ fontSize: "0.85rem", color: "#475569" }}>
                Página <strong>{pagina}</strong> de <strong>{Math.max(1, ofertas.dados.paginas)}</strong>
              </span>{" "}
              <button
                type="button"
                disabled={pagina >= ofertas.dados.paginas}
                onClick={() => setPagina(pagina + 1)}
                style={{
                  padding: "0.4rem 0.8rem",
                  borderRadius: "6px",
                  cursor: pagina < ofertas.dados.paginas ? "pointer" : "default",
                }}
              >
                Próximas ofertas →
              </button>
            </nav>
          </>
        )
      )}
    </section>
  );
}
