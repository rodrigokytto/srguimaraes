import { useState } from "react";
import type { api } from "../lib/api";

type Projeto = Awaited<ReturnType<typeof api.construtora.inteligencia.query>>["sinais"]["projetos"][number];
const nomes = {
  obrasgov: "Obrasgov",
  contratos: "Contratos PNCP",
  pca: "Planejamento PCA",
  transferegov: "Propostas Transferegov",
};
const reais = (n: number | null) =>
  n === null ? "Não informado" : n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export default function ProjetosPublicos({ projetos }: { projetos: Projeto[] }) {
  const [fonte, setFonte] = useState(""),
    [etapa, setEtapa] = useState(""),
    [busca, setBusca] = useState(""),
    [pagina, setPagina] = useState(0);
  const normalizar = (s: string) =>
    s
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase();
  const filtrados = projetos.filter(
    (p) =>
      (!fonte || p.fonte === fonte) &&
      (!etapa || p.etapa === etapa) &&
      normalizar(`${p.objeto} ${p.orgao} ${p.municipios.map((m) => m.cidade).join(" ")}`).includes(normalizar(busca)),
  );
  const atual = Math.min(pagina, Math.max(0, Math.ceil(filtrados.length / 10) - 1));
  return (
    <section aria-label="Projetos e contratos públicos">
      <h3>Projetos, planejamento e execução pública</h3>
      <p>
        Obrasgov: município associado à geometria cadastrada. PNCP: oito prefeituras, sem autarquias; município da
        unidade compradora não comprova local da obra. Na data da coleta: contratos publicados em 90 dias; PCA
        atualizado nos últimos 365 dias. Obrasgov e propostas têm referência própria, independente do filtro de
        empreendimentos.
      </p>
      <p>
        Triagem textual de obras, insumos e serviços: confirme o escopo na fonte. Planejamento e propostas podem não
        avançar. Contrato não comprova início ou conclusão. Valores têm naturezas diferentes e não são somados.
        Registros de fontes diferentes permanecem separados; vínculos só aparecem quando há identificador oficial comum.
      </p>
      <div className="ict-filtros">
        <label>
          Fonte dos projetos
          <select
            aria-label="Fonte dos projetos"
            value={fonte}
            onChange={(e) => {
              setFonte(e.target.value);
              setPagina(0);
            }}
          >
            <option value="">Todas as fontes</option>
            {Object.entries(nomes).map(([id, nome]) => (
              <option key={id} value={id}>
                {nome}
              </option>
            ))}
          </select>
        </label>
        <label>
          Etapa do projeto
          <select
            aria-label="Etapa do projeto"
            value={etapa}
            onChange={(e) => {
              setEtapa(e.target.value);
              setPagina(0);
            }}
          >
            <option value="">Todas as etapas</option>
            {[...new Set(projetos.map((p) => p.etapa))].sort().map((e) => (
              <option key={e}>{e}</option>
            ))}
          </select>
        </label>
        <label>
          Buscar projeto ou órgão
          <input
            value={busca}
            onChange={(e) => {
              setBusca(e.target.value);
              setPagina(0);
            }}
          />
        </label>
      </div>
      <p>{filtrados.length} registros documentais neste recorte. Não equivale ao número de obras únicas.</p>
      {filtrados.length ? (
        <>
          <div className="ict-tabela">
            <table>
              <thead>
                <tr>
                  <th scope="col">Projeto / território</th>
                  <th scope="col">Etapa / referência</th>
                  <th scope="col">Valor informado</th>
                  <th scope="col">Execução / fonte</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.slice(atual * 10, atual * 10 + 10).map((p) => (
                  <tr key={`${p.fonte}:${p.id}`}>
                    <td>
                      {p.objeto}
                      <small>
                        {p.municipios.map((m) => m.cidade).join(" · ")} · {p.orgao}
                      </small>
                      <small>ID: {p.id}</small>
                      <small>
                        Observado em:{" "}
                        {p.observadoEm
                          ? new Date(p.observadoEm).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })
                          : "coleta anterior sem data individual"}
                      </small>
                    </td>
                    <td>
                      {p.etapa}
                      <small>Referência: {p.referencia ?? "não informada"}</small>
                      <small>Previsão na fonte: {p.previsao ?? "não informada"}</small>
                    </td>
                    <td>
                      {reais(p.valor)}
                      <small>{p.naturezaValor}</small>
                    </td>
                    <td>
                      {p.execucaoPct === null
                        ? "Execução física não consolidada"
                        : `${p.execucaoPct.toLocaleString("pt-BR")}% declarados`}
                      {p.execucaoEm && <small>Atualizada em {p.execucaoEm}</small>}
                      {p.financeiro && (
                        <details>
                          <summary>Empenhos Obrasgov</summary>
                          {p.financeiro.estado === "disponivel" ? (
                            <>
                              <small>Empenhado: {reais(p.financeiro.empenhado)}</small>
                              <small>Liquidado: {reais(p.financeiro.liquidado)}</small>
                              <small>Pago: {reais(p.financeiro.pago)}</small>
                            </>
                          ) : (
                            <small>
                              {p.financeiro.estado === "sem_registros"
                                ? "Nenhum empenho retornado"
                                : p.financeiro.estado === "parcial"
                                  ? "Cobertura parcial; valores não consolidados"
                                  : "Consulta financeira indisponível"}
                            </small>
                          )}
                          <a href={p.financeiro.url} target="_blank" rel="noreferrer">
                            Conferir empenhos na fonte
                          </a>
                        </details>
                      )}
                      <p>
                        <a href={p.url} target="_blank" rel="noreferrer">
                          Consultar {nomes[p.fonte]}
                        </a>
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="ict-filtros">
            <button type="button" disabled={!atual} onClick={() => setPagina(atual - 1)}>
              Projetos anteriores
            </button>
            <span>
              Página {atual + 1} de {Math.ceil(filtrados.length / 10)}
            </span>
            <button type="button" disabled={(atual + 1) * 10 >= filtrados.length} onClick={() => setPagina(atual + 1)}>
              Próximos projetos
            </button>
          </div>
        </>
      ) : (
        <p>Sem registros disponíveis neste recorte. Confira a coleta e a cobertura de cada fonte acima.</p>
      )}
    </section>
  );
}
