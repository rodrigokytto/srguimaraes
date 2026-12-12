import { Database, RefreshCw } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import AlertaMercado, { alertaVermelhoAtivo, useRelogioMercado } from "./AlertaMercado";
import { Carregando, Erro } from "./comum";
import "./grupo.css";

const HistoricoImobiliario = lazy(() => import("./HistoricoImobiliario"));

export default function DadosGrupo() {
  const [explorarImoveis, setExplorarImoveis] = useState(false);
  const ambiente = useAmbiente();
  const agora = useRelogioMercado();
  const [parametros] = useSearchParams();
  const [raiz, setRaiz] = useState<string | undefined>(() => parametros.get("raiz") ?? undefined);
  const [termo, setTermo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const r = useCarregar(() => api.dados.grafo.query({ site: SITE, raiz, profundidade: 1 }), [raiz]);
  const situacao = useCarregar(() => api.dados.situacaoImobiliaria.query({ site: SITE }), []);
  const exportar = async () => {
    setOcupado(true);
    setErro("");
    try {
      const documento = await api.dados.exportar.query({ site: SITE, raiz });
      const url = URL.createObjectURL(new Blob([JSON.stringify(documento, null, 2)], { type: "application/ld+json" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = "grafo-grupo-v1.jsonld";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  };
  const sincronizar = async () => {
    setOcupado(true);
    setErro("");
    try {
      await api.dados.sincronizarImobiliaria.mutate({ site: SITE });
      setRaiz(undefined);
      r.recarregar();
      situacao.recarregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  };
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Consultando o grafo e a qualidade das fontes…" />;
  const d = r.dados;
  const centro = d.nos.find((n) => n.id === raiz) ?? d.nos.find((n) => n.tipo === "empresa") ?? d.nos[0];
  const ligados = new Set(
    d.arestas.filter((a) => a.de === centro?.id || a.para === centro?.id).flatMap((a) => [a.de, a.para]),
  );
  const vizinhos = d.nos.filter((n) => n.id !== centro?.id && ligados.has(n.id)).slice(0, 16);
  const filtrados = d.nos.filter((n) =>
    `${n.rotulo} ${n.tipo} ${n.propriedades.codigo ?? ""}`
      .toLocaleLowerCase("pt-BR")
      .includes(termo.toLocaleLowerCase("pt-BR")),
  );
  return (
    <div className="grupo-pagina">
      <header className="plat-topo">
        <div>
          <span className="grupo-eyebrow">Cérebro da empresa · ontologia grupo-v1</span>
          <h1>Base padronizada do grupo</h1>
          <p>
            Entidades padronizadas, relações verificáveis e origem de cada informação. As bases dos outros negócios
            serão conectadas depois.
          </p>
        </div>
        <button
          type="button"
          className="plat-botao"
          disabled={ocupado || !temPermissao(ambiente, "dados.importar")}
          onClick={sincronizar}
        >
          <RefreshCw size={16} aria-hidden="true" />
          {ocupado ? "Atualizando…" : "Atualizar a partir da imobiliária"}
        </button>
      </header>
      {erro && (
        <p className="grupo-erro" role="alert">
          {erro}
        </p>
      )}
      <p>
        Esta base contém projeções atualizadas por comando autorizado; seus totais podem diferir do{" "}
        <Link to="/plataforma/grafo">mapa operacional da imobiliária</Link>, montado na consulta. Zero entidades
        significa que a projeção ainda não foi carregada, não que o acervo esteja vazio.
      </p>
      <button
        type="button"
        className="plat-botao"
        aria-expanded={explorarImoveis}
        onClick={() => setExplorarImoveis((v) => !v)}
      >
        Explorar imóveis e contratos confirmados
      </button>
      {explorarImoveis && (
        <Suspense fallback={<Carregando texto="Abrindo relações imobiliárias…" />}>
          <HistoricoImobiliario />
        </Suspense>
      )}
      <section className="grupo-cartao" aria-label="Atualização da projeção imobiliária">
        <h2>Atualização do acervo na base do grupo</h2>
        {situacao.erro && <Erro mensagem={situacao.erro} tentar={situacao.recarregar} />}
        {situacao.dados && (
          <>
            <p>
              {situacao.dados.acervo} imóveis na origem · {situacao.dados.projetados} projetados ·{" "}
              {situacao.dados.novos} ainda não carregados · {situacao.dados.alterados} com versão diferente.
            </p>
            <p>
              Última observação da imobiliária:{" "}
              {situacao.dados.ultimaObservacao
                ? new Date(situacao.dados.ultimaObservacao).toLocaleString("pt-BR")
                : "nenhuma projeção carregada"}
              .
            </p>
            {situacao.dados.semRegistroNaFonte > 0 && (
              <p>
                {situacao.dados.semRegistroNaFonte} registros da projeção não estão mais na origem. A remoção exige
                revisão; o histórico é preservado.
              </p>
            )}
            <p>
              Atualização por comando da equipe ou fluxo de automação configurado. A consulta desta tela não importa
              dados.
            </p>
          </>
        )}
      </section>
      <p className="grupo-aviso">
        {d.modo === "memoria"
          ? "Repositório temporário: a projeção pode ser reconstruída, mas será perdida ao reiniciar. Banco persistente ainda não configurado."
          : "Banco persistente: dados separados por grupo e empresa."}{" "}
        O grafo não recebe receitas oftalmológicas, dados de saúde ou propriedades fora do padrão.
      </p>
      <section className="plat-numeros" aria-label="Qualidade do grafo">
        {[
          [d.totalNos, "Entidades"],
          [d.totalArestas, "Relações"],
          [d.qualidade.baixaConfianca, "Com baixa confiança"],
          [d.qualidade.rejeitados, "Entradas rejeitadas"],
          [d.qualidade.isolados, "Entidades sem relação"],
        ].map(([v, t]) => (
          <div className="plat-numero" key={t}>
            <span>{t}</span>
            <strong>{v}</strong>
          </div>
        ))}
      </section>
      <section className="grupo-fontes" aria-label="Cobertura das fontes">
        <article>
          <Database aria-hidden="true" />
          <h2>Imobiliária</h2>
          <p>Acervo disponível para projeção. Atualização manual com procedência.</p>
        </article>
        <article>
          <h2>Óticas</h2>
          <p>Aguardando a fonte do sistema de gestão. Nenhum dado fictício carregado.</p>
        </article>
        <article>
          <h2>Construtora</h2>
          <p>Aguardando a fonte de obras, contratos e medições.</p>
        </article>
      </section>
      {!centro ? (
        <section className="grupo-cartao">
          <h2>O grafo está pronto para receber dados</h2>
          <p>
            Atualize a partir da imobiliária para criar as primeiras entidades e relações. Fontes futuras passam pelo
            mesmo padrão e controle de qualidade.
          </p>
        </section>
      ) : (
        <section className="grupo-cartao">
          <div className="grupo-topo">
            <h2>Relações da empresa</h2>
            <button type="button" className="plat-botao sec peq" disabled={ocupado} onClick={exportar}>
              Exportar JSON-LD / PROV
            </button>
            {raiz && (
              <button type="button" className="plat-botao sec peq" onClick={() => setRaiz(undefined)}>
                Ver todas as entidades
              </button>
            )}
          </div>
          <p className="grupo-ajuda">
            Visão resumida de até 16 entidades. Vermelho indica revisão prioritária com evidências ainda válidas, nunca
            compra garantida. Use a lista para consultar qualquer entidade disponível.
          </p>
          <svg
            className="grupo-grafo"
            viewBox="0 0 840 380"
            role="img"
            aria-label={`Grafo de ${centro.rotulo}, com ${vizinhos.length} entidades nesta visualização`}
          >
            {vizinhos.map((n, i) => {
              const a = (i / Math.max(1, vizinhos.length)) * Math.PI * 2;
              const x = 420 + Math.cos(a) * 310;
              const y = 190 + Math.sin(a) * 135;
              return (
                <g key={n.id}>
                  <line x1="420" y1="190" x2={x} y2={y} stroke="#ccd9d2" />
                  <circle
                    cx={x}
                    cy={y}
                    r="8"
                    fill={alertaVermelhoAtivo(n.propriedades.alertaMercado, agora) ? "#B42318" : "#4c9d87"}
                  />
                  <text x={x} y={y + 23} textAnchor="middle" fontSize="10">
                    {n.propriedades.codigo ?? n.rotulo.slice(0, 20)}
                  </text>
                </g>
              );
            })}
            <circle
              cx="420"
              cy="190"
              r="33"
              fill={alertaVermelhoAtivo(centro.propriedades.alertaMercado, agora) ? "#B42318" : "#E0531A"}
            />
            <text x="420" y="194" fill="white" textAnchor="middle" fontSize="10">
              {centro.tipo}
            </text>
            <text x="420" y="244" textAnchor="middle" fontSize="12">
              {centro.rotulo.slice(0, 44)}
            </text>
          </svg>
          <AlertaMercado alerta={centro.propriedades.alertaMercado} agora={agora} />
          {centro.propriedades.evidenciaMercado && (
            <p>
              <a href={centro.propriedades.evidenciaMercado.url} target="_blank" rel="noreferrer">
                Conferir anúncio na fonte original
              </a>{" "}
              · {centro.propriedades.evidenciaMercado.fonte} · referência{" "}
              {centro.propriedades.evidenciaMercado.referencia}
            </p>
          )}
          {centro.propriedades.mercado && (
            <section aria-label="Evidência da análise de mercado">
              <h3>Análise de mercado · preço anunciado</h3>
              <ul aria-label="Fontes da análise">
                {vizinhos
                  .filter((n) => n.propriedades.evidenciaMercado)
                  .map((n) => (
                    <li key={n.id}>
                      {d.arestas.some((a) => a.de === centro.id && a.para === n.id && a.tipo === "BASEIA_SE")
                        ? "Comparável"
                        : "Anúncio analisado"}
                      :{" "}
                      <a href={n.propriedades.evidenciaMercado!.url} target="_blank" rel="noreferrer">
                        {n.rotulo}
                      </a>{" "}
                      · observado em{" "}
                      {new Date(n.propriedades.evidenciaMercado!.observadoEm).toLocaleString("pt-BR", {
                        timeZone: "America/Cuiaba",
                      })}
                    </li>
                  ))}
              </ul>
              <p>
                {centro.propriedades.mercado.cidade} · {centro.propriedades.mercado.bairro} ·{" "}
                {centro.propriedades.mercado.tipo} · {centro.propriedades.mercado.operacao}
              </p>
              <p>
                Área: {centro.propriedades.mercado.area ?? "não informada"} m² (
                {centro.propriedades.mercado.baseArea ?? "sem base"}). Preço por m²:{" "}
                {centro.propriedades.mercado.precoM2?.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) ??
                  "indisponível"}
                .
              </p>
              <p>
                Mediana do acervo:{" "}
                {centro.propriedades.mercado.medianaM2?.toLocaleString("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                }) ?? "amostra insuficiente"}{" "}
                · {centro.propriedades.mercado.amostra} comparáveis · diferença{" "}
                {centro.propriedades.mercado.diferencaPct === null
                  ? "indisponível"
                  : `${centro.propriedades.mercado.diferencaPct}%`}
                .
              </p>
              <p>
                Método: {centro.propriedades.mercado.metodo}. As relações BASEIA_SE identificam os anúncios usados.
                Exige revisão humana; não confirma venda nem retorno.
              </p>
            </section>
          )}
          <p className="grupo-ajuda">
            Origem: {centro.fonte.sistema} · atualização da fonte:{" "}
            {new Date(centro.fonte.observadoEm).toLocaleString("pt-BR")} · confiança da origem:{" "}
            {Math.round(centro.fonte.confianca * 100)}%. Confiança informada pela fonte; não é probabilidade de venda.
          </p>
        </section>
      )}
      <section className="grupo-cartao">
        <div className="grupo-topo">
          <h2>Catálogo de entidades</h2>
          <label>
            Buscar por nome, tipo ou código
            <input value={termo} onChange={(e) => setTermo(e.target.value)} />
          </label>
        </div>
        <p className="grupo-ajuda">
          {d.truncado
            ? "A resposta foi limitada a 1.000 entidades. Refine pela raiz para consultar uma vizinhança."
            : `${filtrados.length} entidades nesta consulta.`}
        </p>
        <div className="tabela-rolagem">
          <table className="tabela">
            <caption className="so-leitor">Entidades e sua procedência</caption>
            <thead>
              <tr>
                <th>Entidade</th>
                <th>Tipo</th>
                <th>Fonte</th>
                <th>Qualidade</th>
              </tr>
            </thead>
            <tbody>
              {filtrados.slice(0, 100).map((n) => (
                <tr key={n.id}>
                  <td>
                    <button type="button" className="grupo-link" onClick={() => setRaiz(n.id)}>
                      {n.propriedades.codigo ? `${n.propriedades.codigo} · ` : ""}
                      {n.rotulo}
                      {alertaVermelhoAtivo(n.propriedades.alertaMercado, agora) && (
                        <strong className="mercado-alerta-etiqueta"> · Alerta vermelho</strong>
                      )}
                    </button>
                  </td>
                  <td>{n.tipo}</td>
                  <td>
                    {n.fonte.sistema} · v{n.fonte.versao}
                  </td>
                  <td>{n.fonte.confianca < 0.8 ? "Revisar confiança" : "Origem declarada"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtrados.length > 100 && <p>Mostrando os primeiros 100 resultados. Refine a busca.</p>}
      </section>
    </div>
  );
}
