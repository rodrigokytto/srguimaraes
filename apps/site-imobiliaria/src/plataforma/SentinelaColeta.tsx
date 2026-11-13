import { useEffect, useState } from "react";
import { api, mensagemErro } from "../lib/api";
import { reais } from "../lib/formato";
import { useCarregar } from "../lib/marca";

const data = (valor?: string | null) =>
  valor && Number.isFinite(Date.parse(valor))
    ? new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Cuiaba" }).format(
        new Date(valor),
      )
    : "Não informada";
export function SentinelaColeta({ site, aoAtualizar }: { site: string; aoAtualizar: () => void }) {
  const [dias, setDias] = useState(7),
    [fonte, setFonte] = useState(""),
    [tipo, setTipo] = useState<"" | "novo" | "queda" | "alta">(""),
    [pagina, setPagina] = useState(0);
  const [coletando, setColetando] = useState(false),
    [mensagem, setMensagem] = useState<string | null>(null);
  const r = useCarregar(
    () =>
      api.leiloes.mercado.sentinela.query({ site, dias, pagina, fonte: fonte || undefined, tipo: tipo || undefined }),
    [site, dias, pagina, fonte, tipo],
  );
  const atualizar = r.recarregar;
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") atualizar();
    }, 60000);
    return () => window.clearInterval(id);
  }, [atualizar]);
  async function coletar() {
    setColetando(true);
    setMensagem(null);
    try {
      await api.leiloes.mercado.coletar.mutate({ site });
      setMensagem(
        "Solicitação processada. Confira o resultado por fonte; coletas já concluídas hoje não são repetidas.",
      );
      setPagina(0);
      atualizar();
      aoAtualizar();
    } catch (e) {
      setMensagem(mensagemErro(e));
    } finally {
      setColetando(false);
    }
  }
  return (
    <section
      aria-labelledby="sentinela-coleta-titulo"
      style={{ background: "white", border: "1px solid #d5ddd8", borderRadius: 12, padding: 20 }}
    >
      <h2 id="sentinela-coleta-titulo">Alertas da coleta real</h2>
      <p>
        Primeiras observações após a carga inicial e mudanças de preço documentadas. Não comprovam disponibilidade ou
        venda. Histórico limitado às observações preservadas.
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "end" }}>
        <label>
          Período dos alertas
          <select
            value={dias}
            onChange={(e) => {
              setDias(Number(e.target.value));
              setPagina(0);
            }}
          >
            {[1, 7, 30, 60].map((d) => (
              <option key={d} value={d}>
                Últimos {d} dias
              </option>
            ))}
          </select>
        </label>
        <label>
          Fonte dos alertas
          <select
            value={fonte}
            onChange={(e) => {
              setFonte(e.target.value);
              setPagina(0);
            }}
          >
            <option value="">Todas as fontes</option>
            {r.dados?.fontes
              .filter((f) => f.id !== "acervo")
              .map((f) => (
                <option key={f.id} value={f.id}>
                  {f.nome}
                </option>
              ))}
          </select>
        </label>
        <label>
          Tipo de alerta
          <select
            value={tipo}
            onChange={(e) => {
              setTipo(e.target.value as typeof tipo);
              setPagina(0);
            }}
          >
            <option value="">Todos</option>
            <option value="novo">Primeira observação</option>
            <option value="queda">Queda de preço</option>
            <option value="alta">Aumento de preço</option>
          </select>
        </label>
        <button
          className="botao botao-contorno"
          type="button"
          disabled={r.carregando || coletando}
          onClick={() => {
            atualizar();
            aoAtualizar();
          }}
        >
          Atualizar alertas
        </button>
        <button className="botao" type="button" disabled={coletando} onClick={() => void coletar()}>
          {coletando ? "Consultando fontes…" : "Executar coleta real"}
        </button>
      </div>
      <p>
        Consulta: {data(r.dados?.consultadoEm)} · horário de Cuiabá. Atualização automática dos alertas a cada minuto
        com esta página visível.
      </p>
      {mensagem && <p role="status">{mensagem}</p>}
      {r.erro && <p role="alert">Não foi possível consultar os alertas: {r.erro}</p>}
      {r.carregando && <p role="status">Consultando histórico registrado…</p>}
      {r.dados && (
        <>
          <details>
            <summary>Estado da coleta por fonte</summary>
            <ul>
              {r.dados.fontes
                .filter((f) => f.id !== "acervo")
                .map((f) => (
                  <li key={f.id}>
                    <strong>{f.nome}</strong> · {f.habilitado ? "Habilitada" : "Desabilitada"} ·{" "}
                    {f.modo === "coleta_diaria" ? "Coleta diária" : "Importação autorizada"} ·{" "}
                    {f.ultima?.estado ?? "Sem execução registrada"} ·{" "}
                    {data(f.ultima?.concluidaEm ?? f.ultima?.iniciadaEm)}
                    {f.ultima?.recebidos !== undefined && ` · ${f.ultima.recebidos} registros recebidos`}
                    {f.ultima && "detalhe" in f.ultima && f.ultima.detalhe && <p>{f.ultima.detalhe}</p>}
                  </li>
                ))}
            </ul>
          </details>
          <p>{r.dados.total} alertas no filtro atual. A carga inicial não é contabilizada como novidade.</p>
          {!r.dados.total && <p>Nenhum alerta confirmado neste período e filtro.</p>}
          <ol style={{ paddingLeft: 20 }}>
            {r.dados.alertas.map((a) => (
              <li key={a.id} style={{ marginBottom: 16 }}>
                <strong>
                  {a.tipo === "novo"
                    ? "Primeira observação"
                    : a.tipo === "queda"
                      ? "Queda de preço"
                      : "Aumento de preço"}
                  : {a.titulo}
                </strong>
                <p>
                  {r.dados?.fontes.find((f) => f.id === a.fonte)?.nome ?? a.fonte} · {a.cidade} · {a.bairro} ·{" "}
                  {data(a.em)}
                </p>
                <p>
                  {a.anterior === null
                    ? `Preço observado: ${reais(a.atual, true)}`
                    : `${reais(a.anterior, true)} (${data(a.anteriorEm)}) → ${reais(a.atual, true)} (${data(a.em)}) · ${a.variacaoPct}%`}
                </p>
                {/^https?:\/\//i.test(a.url) && (
                  <a href={a.url} target="_blank" rel="noopener noreferrer">
                    Abrir anúncio na fonte
                  </a>
                )}
              </li>
            ))}
          </ol>
          <nav aria-label="Páginas dos alertas" style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <button
              className="botao botao-contorno"
              type="button"
              disabled={pagina === 0 || r.carregando}
              onClick={() => setPagina((p) => p - 1)}
            >
              Anterior
            </button>
            <span>
              Página {pagina + 1} de {Math.max(1, Math.ceil(r.dados.total / 25))}
            </span>
            <button
              className="botao botao-contorno"
              type="button"
              disabled={(pagina + 1) * 25 >= r.dados.total || r.carregando}
              onClick={() => setPagina((p) => p + 1)}
            >
              Próxima
            </button>
          </nav>
        </>
      )}
    </section>
  );
}
