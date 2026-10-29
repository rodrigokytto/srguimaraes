import { useState } from "react";
import { Link } from "react-router-dom";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
import { dinheiroNegocio } from "./negocios-tipos";
import "./negocios-regional.css";

const data = (s: string | null) =>
  s ? new Date(s).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" }) : "Sem observação registrada";
const estados: Record<string, string> = {
  recente: "Sucesso recente",
  desligada: "Desligada",
  sem_sucesso: "Sem sucesso registrado",
  revisar: "Conferir falha posterior",
  desatualizada: "Sucesso com mais de 48 horas",
};
export function NegociosRegional() {
  const ambiente = useAmbiente();
  return temPermissao(ambiente, "integracoes.ler") ? (
    <AnaliseRegional />
  ) : (
    <section className="grupo-cartao">
      <h2>Inteligência regional</h2>
      <p>
        A leitura das fontes de mercado exige permissão de integrações. A carteira comercial permanece disponível
        conforme seu perfil.
      </p>
    </section>
  );
}
function AnaliseRegional() {
  const r = useCarregar(() => api.leiloes.mercado.regional.query({ site: SITE }), []);
  const [cidade, setCidade] = useState("");
  if (r.erro)
    return (
      <section className="grupo-cartao" aria-label="Inteligência regional">
        <h2>Inteligência regional</h2>
        <Erro mensagem={r.erro} tentar={r.recarregar} />
        <p>Falha na consulta não comprova ausência de oportunidades. A carteira abaixo preserva seu histórico.</p>
      </section>
    );
  if (!r.dados) return <Carregando texto="Analisando a cobertura regional já disponível…" />;
  const d = r.dados;
  const concorrentes = d.concorrentes.filter((c) => !cidade || c.cidade === cidade);
  const candidatos = d.candidatos.filter((c) => !cidade || c.cidade === cidade);
  return (
    <section className="grupo-cartao negocios-regional" aria-label="Inteligência regional">
      <header>
        <div>
          <span className="plat-sobrancelha">Tangará da Serra e região</span>
          <h2>Oportunidades e cobertura do mercado</h2>
          <p>Leitura em {data(d.consultadoEm)}. Fonte, atualidade e próxima conferência acompanham cada sinal.</p>
        </div>
        <button type="button" className="plat-botao sec" onClick={r.recarregar}>
          Reanalisar dados disponíveis
        </button>
      </header>
      <div className="negocios-regional-indicadores">
        <div>
          <strong>{d.indicadores.anunciosExternosRecentes.toLocaleString("pt-BR")}</strong>
          <span>Anúncios externos recentes</span>
        </div>
        <div>
          <strong>
            {d.indicadores.concorrentesObservados} / {d.indicadores.concorrentesCatalogados}
          </strong>
          <span>Empresas do catálogo com anúncio recente</span>
        </div>
        <div>
          <strong>{d.indicadores.candidatos}</strong>
          <span>Candidatos que passaram pelos filtros</span>
        </div>
        <div>
          <strong>{d.indicadores.municipiosSemOfertaExterna}</strong>
          <span>Municípios sem oferta externa observada</span>
        </div>
      </div>
      <p className="grupo-aviso">
        Cobertura parcial. Concorrente catalogado não significa integração ativa. Anúncios não são compradores,
        autorização de parceria ou disponibilidade confirmada.
      </p>
      <label className="negocios-empresa">
        Município da análise
        <select value={cidade} onChange={(e) => setCidade(e.target.value)}>
          <option value="">Toda a região monitorada</option>
          {d.cidades.map((c) => (
            <option key={c.cidade}>{c.cidade}</option>
          ))}
        </select>
      </label>
      <div className="negocios-regional-links">
        <Link to="/plataforma/mercado">Conferir e atualizar fontes de mercado</Link>
        <Link to="/plataforma/demanda">Cruzar com a procura própria</Link>
        <Link to="/plataforma/grafo">Investigar conexões no grafo</Link>
      </div>
      <h3>Candidatos para parceria e conferência</h3>
      <p>
        Comparação com anúncios do próprio acervo, no mesmo recorte. Não representa avaliação nem preço de venda
        efetiva. Use <strong>Atualizar oportunidades</strong>, abaixo, para incluir os candidatos atuais na frente de
        parcerias.
      </p>
      {!candidatos.length ? (
        <p>
          Nenhum candidato elegível neste recorte. Verifique cobertura, amostra, atualidade das fontes e demandas reais
          antes de concluir que não há mercado.
        </p>
      ) : (
        <div className="negocios-regional-candidatos">
          {candidatos.slice(0, 20).map((c) => (
            <div key={c.id} className="negocios-regional-item">
              <h4>{c.titulo}</h4>
              <p>
                {c.cidade} · {c.bairro || "Bairro não informado"}
              </p>
              <strong>{dinheiroNegocio(c.precoCentavos)}</strong>
              <p>
                {c.diferencaPct.toLocaleString("pt-BR")}% em relação ao m² anunciado do acervo. Amostra de {c.amostra}{" "}
                comparáveis.
              </p>
              <p>
                Fonte: {c.fonte} · {data(c.observadoEm)}
              </p>
              <p>
                Próximo passo: conferir identidade, disponibilidade, autorização, documentação e interesse comercial.
              </p>
              <a href={c.url} target="_blank" rel="noreferrer">
                Abrir evidência pública
              </a>
              {c.grafoId && (
                <Link to={`/plataforma/dados?raiz=${encodeURIComponent(c.grafoId)}`}>
                  Investigar relações desta oferta
                </Link>
              )}
            </div>
          ))}
        </div>
      )}
      {candidatos.length > 20 && (
        <p>Exibindo 20 de {candidatos.length} candidatos. Filtre o município para aprofundar.</p>
      )}
      <details>
        <summary>Cobertura por município</summary>
        <div className="negocios-regional-tabela">
          <table>
            <caption>Anúncios recentes por município, sem contar compradores</caption>
            <thead>
              <tr>
                <th>Município</th>
                <th>Estoque próprio</th>
                <th>Ofertas externas</th>
                <th>Candidatos</th>
              </tr>
            </thead>
            <tbody>
              {d.cidades
                .filter((c) => !cidade || c.cidade === cidade)
                .map((c) => (
                  <tr key={c.cidade}>
                    <th scope="row">{c.cidade}</th>
                    <td>{c.ofertasProprias}</td>
                    <td>{c.ofertasExternas}</td>
                    <td>{c.candidatos}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </details>
      <details>
        <summary>Concorrentes identificados e observados ({concorrentes.length})</summary>
        <p>
          Catálogo aberto à ampliação. Sem anúncio recente significa lacuna de coleta, não ausência de atuação da
          empresa.
        </p>
        <ul className="negocios-regional-lista">
          {concorrentes.map((c) => (
            <li key={c.id}>
              <a href={c.url} target="_blank" rel="noreferrer">
                {c.nome}
              </a>
              <span>
                {c.cidade} ·{" "}
                {c.estado === "observado"
                  ? `${c.recentes} anúncios recentes`
                  : c.estado === "desatualizado"
                    ? "Referências antigas, reconferir"
                    : "Identificado, sem anúncio coletado"}
              </span>
              <small>{data(c.ultimaObservacaoEm)}</small>
              <small>
                {c.naturezaReferencia === "documental"
                  ? "Referência documental da Câmara de 13/11/2025, sujeita a conferência atual."
                  : c.naturezaReferencia === "catalogo_existente"
                    ? "Referência do catálogo de captura assistida, sem conector automático presumido."
                    : "Site público identificado para pesquisa."}
              </small>
            </li>
          ))}
        </ul>
      </details>
      <details>
        <summary>Saúde das fontes e critérios</summary>
        <ul className="negocios-regional-lista">
          {d.fontes.map((f) => (
            <li key={f.id}>
              <strong>{f.nome}</strong>
              <span>{estados[f.estado] ?? f.estado}</span>
              <small>Último sucesso: {data(f.ultimoSucessoEm)}</small>
              <small>Última tentativa: {data(f.ultimaTentativaEm)}</small>
            </li>
          ))}
        </ul>
        <ul>
          {d.limites.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      </details>
    </section>
  );
}
