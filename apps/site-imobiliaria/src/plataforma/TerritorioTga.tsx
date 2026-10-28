import { useState } from "react";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";

const numero = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
const reais = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export function TerritorioTga() {
  const ambiente = useAmbiente();
  const r = useCarregar(() => api.integracoes.territorio.consultar.query({ site: SITE }), []);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  async function atualizar() {
    setOcupado(true);
    setErro("");
    try {
      await api.integracoes.territorio.atualizar.mutate({ site: SITE, confirmado: true });
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
      r.recarregar();
    }
  }
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Consultando cobertura de Tangará da Serra…" />;
  const { cobertura, camadas } = r.dados;
  return (
    <section aria-labelledby="territorio-tga-titulo">
      <h2 id="territorio-tga-titulo">Tangará da Serra · território e oportunidades</h2>
      <p>{r.dados.aviso}</p>
      {temPermissao(ambiente, "integracoes.verificar") && (
        <button type="button" onClick={atualizar} disabled={ocupado}>
          {ocupado ? "Atualizando IBGE…" : "Atualizar dados públicos do IBGE"}
        </button>
      )}
      {erro && <p role="alert">{erro}</p>}
      <dl className="mdi-resumo">
        <div>
          <dt>Referências locais observadas</dt>
          <dd>{numero(cobertura.resumo.referencias)}</dd>
        </div>
        <div>
          <dt>Observadas nos últimos 30 dias</dt>
          <dd>{numero(cobertura.resumo.recentes)}</dd>
        </div>
        <div>
          <dt>Fontes externas observadas</dt>
          <dd>{numero(cobertura.resumo.fontesObservadas)}</dd>
        </div>
        <div>
          <dt>Coordenadas publicadas</dt>
          <dd>{numero(cobertura.resumo.comCoordenadas)}</dd>
        </div>
        <div>
          <dt>Candidatos para análise de compra</dt>
          <dd>{numero(cobertura.resumo.candidatosCompra)}</dd>
        </div>
      </dl>
      <details>
        <summary>Estatísticas oficiais, distritos e qualidade das fontes</summary>
        {camadas.map((c) => (
          <article key={c.id}>
            <h3>
              <a href={c.fonte} target="_blank" rel="noreferrer">
                IBGE · {c.id}
              </a>
            </h3>
            <p>
              Estado: {c.estado.replaceAll("_", " ")} · Coleta:{" "}
              {c.coletadoEm ? new Date(c.coletadoEm).toLocaleString("pt-BR") : "ainda não realizada"}
            </p>
            {c.dados?.indicadores?.map((i) => (
              <p key={i.id}>
                {i.nome}:{" "}
                <strong>
                  {numero(i.valor)} {i.unidade}
                </strong>{" "}
                · referência {i.periodo}
              </p>
            ))}
            {c.dados?.distritos && <p>Distritos: {c.dados.distritos.map((d) => d.nome).join(", ")}.</p>}
            {c.dados?.poligonos && (
              <p>Malha municipal simplificada disponível na fonte; não representa limites de cada imóvel.</p>
            )}
          </article>
        ))}
        {r.dados.documentos.map((d) => (
          <p key={d.url}>
            <a href={d.url} target="_blank" rel="noreferrer">
              {d.nome}
            </a>{" "}
            · referência pública
          </p>
        ))}
      </details>
      <p>{cobertura.aviso}</p>
      <details>
        <summary>Cobertura por bairro e concorrente</summary>
        <h3>Bairros informados nos anúncios</h3>
        <ul>
          {cobertura.porBairro.map((b) => (
            <li key={b.nome}>
              {b.nome}: {b.referencias} referências, {b.recentes} recentes, {b.comCoordenadas} com coordenadas.
            </li>
          ))}
        </ul>
        <h3>Fontes observadas</h3>
        <ul>
          {cobertura.porFonte.map((f) => (
            <li key={f.nome}>
              {f.nome}: {f.referencias} referências, {f.recentes} recentes.
            </li>
          ))}
        </ul>
        {!cobertura.resumo.referencias && <p>Ainda não há anúncios locais coletados.</p>}
      </details>
      <details>
        <summary>Localizações publicadas nas fontes</summary>
        <p>Até 300 referências recentes. Precisão não confirmada; confira o endereço na fonte e em visita.</p>
        <ul>
          {cobertura.pontos.map((p) => (
            <li key={p.url}>
              <a href={p.url} target="_blank" rel="noreferrer">
                {p.titulo}
              </a>{" "}
              · {p.fonte} · {p.bairro || "bairro não informado"} · latitude {p.latitude}, longitude {p.longitude} ·
              observado em {new Date(p.observadoEm).toLocaleDateString("pt-BR")}
            </li>
          ))}
        </ul>
        {!cobertura.pontos.length && <p>Nenhuma coordenada publicada foi coletada para os anúncios recentes.</p>}
      </details>
      <h3>Candidatos de compra abaixo dos comparáveis</h3>
      <p>{cobertura.criterio}</p>
      {!cobertura.oportunidades.length && (
        <p>
          A amostra atual ainda não identificou candidatos com esses critérios. Ausência de candidatos não significa
          ausência de oportunidades.
        </p>
      )}
      {cobertura.oportunidades.map((o) => (
        <article key={o.url}>
          <h4>
            <a href={o.url} target="_blank" rel="noreferrer">
              {o.titulo}
            </a>
          </h4>
          <p>
            {o.bairro} · {reais(o.preco)} · {o.area} m² ({o.baseArea}) · {o.diferencaPct}% contra a mediana de{" "}
            {reais(o.medianaM2)}/m².
          </p>
          <p>
            Fonte: {o.fonte} · observado em {new Date(o.observadoEm).toLocaleDateString("pt-BR")} · {o.amostra}{" "}
            comparáveis de {o.fontes} fontes.
          </p>
          <details>
            <summary>Conferir evidências (até 20 comparáveis)</summary>
            <ul>
              {o.comparaveis.map((c) => (
                <li key={c.url}>
                  <a href={c.url} target="_blank" rel="noreferrer">
                    {c.fonte}
                  </a>{" "}
                  · {reais(c.preco)} · {c.area} m² · {new Date(c.observadoEm).toLocaleDateString("pt-BR")}
                </li>
              ))}
            </ul>
          </details>
        </article>
      ))}
    </section>
  );
}
