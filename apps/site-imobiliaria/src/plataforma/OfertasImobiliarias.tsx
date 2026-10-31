import { useState } from "react";
import { api, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
export function OfertasImobiliarias() {
  const [fonte, setFonte] = useState("");
  const [operacao, setOperacao] = useState<"" | "venda" | "locacao">("");
  const [pagina, setPagina] = useState(1);
  const fontes = useCarregar(() => api.integracoes.mercado.fontesAcompanhadas.query({ site: SITE }), []);
  const ofertas = useCarregar(
    () =>
      api.integracoes.mercado.ofertasPublicas.query({
        site: SITE,
        fonte: fonte || undefined,
        operacao: operacao || undefined,
        pagina,
      }),
    [fonte, operacao, pagina],
  );
  return (
    <section aria-labelledby="ofertas-imobiliarias-titulo">
      <h2 id="ofertas-imobiliarias-titulo">Ofertas públicas das 19 imobiliárias</h2>
      <p>
        Coleta diária pela rotina da instalação. Cada fonte informa sua última tentativa e cobertura; uma falha preserva
        as referências anteriores. A quantidade observada não comprova o catálogo completo da empresa.
      </p>
      {fontes.erro && <Erro mensagem={fontes.erro} tentar={fontes.recarregar} />}
      <details>
        <summary>Conferir as 19 fontes e pendências</summary>
        {fontes.dados?.map((f) => (
          <article key={f.id}>
            <h3>
              {f.origem ? (
                <a href={f.origem} target="_blank" rel="noreferrer">
                  {f.nome}
                </a>
              ) : (
                f.nome
              )}
            </h3>
            <p>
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
              <p>
                Última tentativa: {new Date(f.ultimaExecucao.iniciadaEm).toLocaleString("pt-BR")}.{" "}
                {f.ultimaExecucao.detalhe}
              </p>
            )}
            {f.ultimaExecucao?.cobertura && (
              <p>
                Cobertura {f.ultimaExecucao.cobertura.estado}: {f.ultimaExecucao.cobertura.paginas} páginas,{" "}
                {f.ultimaExecucao.cobertura.descobertos} links encontrados, {f.ultimaExecucao.cobertura.lidos} detalhes
                lidos, {f.ultimaExecucao.cobertura.semDados} sem dados suficientes, {f.ultimaExecucao.cobertura.falhas}{" "}
                falhas ou bloqueios.
              </p>
            )}
          </article>
        ))}
      </details>
      <div className="mdi-topo">
        <label>
          Imobiliária da oferta{" "}
          <select
            aria-label="Imobiliária da oferta"
            value={fonte}
            onChange={(e) => {
              setFonte(e.target.value);
              setPagina(1);
            }}
          >
            <option value="">Todas as 19</option>
            {fontes.dados?.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nome}
              </option>
            ))}
          </select>
        </label>
        <label>
          Finalidade da oferta{" "}
          <select
            aria-label="Finalidade da oferta"
            value={operacao}
            onChange={(e) => {
              setOperacao(e.target.value as typeof operacao);
              setPagina(1);
            }}
          >
            <option value="">Venda e locação</option>
            <option value="venda">Venda</option>
            <option value="locacao">Locação</option>
          </select>
        </label>
      </div>
      {ofertas.erro && <Erro mensagem={ofertas.erro} tentar={ofertas.recarregar} />}
      {ofertas.carregando ? (
        <Carregando texto="Consultando ofertas coletadas…" />
      ) : (
        ofertas.dados && (
          <>
            <p>
              {ofertas.dados.total} referências encontradas. {ofertas.dados.aviso}
            </p>
            <ul className="mdi-lista">
              {ofertas.dados.itens.map((o) => (
                <li key={`${o.fonte}:${o.referencia}`}>
                  <article>
                    <h3>
                      <a href={o.url} target="_blank" rel="noreferrer">
                        {o.titulo}
                      </a>
                    </h3>
                    <p>
                      {o.operacao === "locacao" ? "Locação" : "Venda"} ·{" "}
                      {o.preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      {o.operacao === "locacao" ? "/mês" : ""} · {o.bairro || "Bairro não informado"}, {o.cidade}
                    </p>
                    <p>
                      {o.area ? `${o.area} m² (${o.baseArea ?? "base não informada"}) · ` : "Área não informada · "}
                      Fonte: {fontes.dados?.find((f) => f.id === o.fonte)?.nome ?? o.fonte} · observado em{" "}
                      {new Date(o.observadoEm).toLocaleString("pt-BR")}
                    </p>
                    {o.sinais.diasAcompanhados !== null && (
                      <p>
                        Acompanhado há {o.sinais.diasAcompanhados} dias. Primeira observação na coleta, não data de
                        entrada no mercado.
                      </p>
                    )}
                    {o.sinais.mudanca && (
                      <p>
                        {o.sinais.mudanca.variacaoPct < 0
                          ? "Redução"
                          : o.sinais.mudanca.variacaoPct > 0
                            ? "Aumento"
                            : "Sem mudança"}{" "}
                        de preço pedido: {Math.abs(o.sinais.mudanca.variacaoPct)}%. De{" "}
                        {o.sinais.mudanca.anterior.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} para{" "}
                        {o.sinais.mudanca.atual.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}. Não
                        representa desconto negociado ou venda concluída.
                      </p>
                    )}
                    {o.sinais.historico.length > 0 && (
                      <details>
                        <summary>Histórico de preços observados ({o.sinais.historico.length})</summary>
                        {!o.sinais.mudanca && (
                          <p>Ainda não há duas observações com contexto compatível para calcular variação.</p>
                        )}
                        <ul>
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
                      <p>Não reobservado na última tentativa; confirme a disponibilidade na fonte.</p>
                    )}
                  </article>
                </li>
              ))}
            </ul>
            {!ofertas.dados.total && (
              <p>Ainda não há referências para esse filtro. Confira o estado das fontes acima.</p>
            )}
            <nav aria-label="Páginas das ofertas">
              <button type="button" disabled={pagina <= 1} onClick={() => setPagina(pagina - 1)}>
                Ofertas anteriores
              </button>{" "}
              <span>
                Página {pagina} de {Math.max(1, ofertas.dados.paginas)}
              </span>{" "}
              <button type="button" disabled={pagina >= ofertas.dados.paginas} onClick={() => setPagina(pagina + 1)}>
                Próximas ofertas
              </button>
            </nav>
          </>
        )
      )}
    </section>
  );
}
