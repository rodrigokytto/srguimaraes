import { useState } from "react";
import type { api } from "../lib/api";

type Dados = Awaited<ReturnType<typeof api.construtora.inteligencia.query>>;
const n = (v: number | null) => (v === null ? "Sem dado" : v.toLocaleString("pt-BR"));
export function DiagnosticoTerritorial({ dados: d }: { dados: Dados }) {
  const [ordem, setOrdem] = useState("cidade");
  const cidades = [...d.diagnosticos].sort((a, b) =>
    ordem === "unidades"
      ? (b.unidadesInformadas ?? -1) - (a.unidadesInformadas ?? -1)
      : ordem === "financiamentos"
        ? (b.financiamentos12m ?? -1) - (a.financiamentos12m ?? -1)
        : a.cidade.localeCompare(b.cidade, "pt-BR"),
  );
  const exportar = () => {
    const url = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            {
              atualizadoEm: d.atualizadoEm,
              periodo: d.periodo,
              janelaEmpreendimentos: d.cobertura.temporal,
              janelaFinanciamentos: d.cobertura.referenciaFinanciamentos,
              coletadoEm: d.cobertura.coletadoEm,
              diagnosticos: d.diagnosticos,
              sinaisPublicos: d.sinais,
              acompanhamento: d.acompanhamento,
              projetosPrivados: d.projetosPrivados,
              operacaoPropria: d.operacao,
              fontes: d.fontesEstrategicas,
              contextoEditorial: d.contextoVerificado,
            },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "diagnostico-construtora.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <section className="grupo-cartao">
      <div className="ict-filtros">
        <div>
          <h2>Diagnóstico territorial</h2>
          <p>Apoio ao estudo de produto e cobertura do mercado.</p>
        </div>
        <button type="button" onClick={exportar}>
          Exportar diagnóstico e fontes
        </button>
      </div>
      <label className="ict-ordenacao">
        Ordenar municípios{" "}
        <select value={ordem} onChange={(e) => setOrdem(e.target.value)}>
          <option value="cidade">Nome da cidade</option>
          <option value="unidades">Unidades informadas na amostra</option>
          <option value="financiamentos">Financiamentos na janela de 12 meses</option>
        </select>
      </label>
      <div className="ict-tabela">
        <table>
          <caption>
            A ordenação compara volume observado; não é ranking de atratividade ou participação de mercado.
          </caption>
          <thead>
            <tr>
              <th scope="col">Município</th>
              <th scope="col">Empreendimentos</th>
              <th scope="col">Unidades / cobertura</th>
              <th scope="col">Obras próprias</th>
              <th scope="col">Financiamentos 12m</th>
              <th scope="col">Qualidade e próximo estudo</th>
            </tr>
          </thead>
          <tbody>
            {cidades.map((c) => (
              <tr key={c.cidade}>
                <th scope="row">{c.cidade}</th>
                <td>{n(c.empreendimentos)}</td>
                <td>
                  {n(c.unidadesInformadas)}
                  <small>
                    {c.comUnidades} de {c.empreendimentos} registros com unidades
                  </small>
                </td>
                <td>{n(c.obrasProprias)}</td>
                <td>
                  {n(c.financiamentos12m)}
                  <small>Até {d.cobertura.referenciaFinanciamentos ?? "referência indisponível"}</small>
                </td>
                <td>
                  {c.leitura}
                  <small>
                    {c.comFonte} com link de fonte · {c.semData} sem data de assinatura no recorte
                  </small>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="grupo-ajuda">
        Unidades são o total declarado nos registros, incluindo diferentes situações; não representam estoque à venda.
        Financiamentos mantêm a janela original de 12 meses, independentemente do filtro de empreendimentos.
      </p>
    </section>
  );
}
export function FontesEstrategicas({ dados: d }: { dados: Dados }) {
  const [tema, setTema] = useState("");
  const fontes = d.fontesEstrategicas.filter((f) => !tema || f.tema === tema);
  return (
    <>
      <section className="grupo-cartao">
        <h2>Fontes para vantagem competitiva</h2>
        <p>
          Pesquisa verificada em 26/10/2026. O estado de cada fonte distingue dados já usados de integrações ainda a
          desenvolver.
        </p>
        <label className="ict-ordenacao">
          Tema da fonte{" "}
          <select value={tema} onChange={(e) => setTema(e.target.value)}>
            <option value="">Todos os temas</option>
            {[...new Set(d.fontesEstrategicas.map((f) => f.tema))].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <div className="ict-estudos">
          {fontes.map((f) => (
            <article key={f.id}>
              <span className="grupo-eyebrow">
                {f.tema} · prioridade {f.prioridade.toLowerCase()}
              </span>
              <h3>{f.nome}</h3>
              <p>
                <strong>{f.estado}</strong>
              </p>
              <p>{f.utilidade}</p>
              <details>
                <summary>Dados, acesso e próximo passo</summary>
                <p>{f.dados}</p>
                <p>
                  <strong>Acesso:</strong> {f.acesso}
                </p>
                <p>
                  <strong>Limite:</strong> {f.limite}
                </p>
                <p>
                  <strong>Próximo passo:</strong> {f.proximoPasso}
                </p>
              </details>
              <a href={f.url} target="_blank" rel="noreferrer">
                Consultar fonte<span className="ict-sr"> {f.nome}</span>
              </a>
            </article>
          ))}
        </div>
      </section>
      <section className="grupo-cartao">
        <h2>Evidências territoriais verificadas</h2>
        <p>
          Contexto editorial com referência própria, independente do filtro temporal. Estes fatos não são somados aos
          indicadores nem vinculam empresas por semelhança de nome.
        </p>
        <div className="ict-estudos">
          {d.contextoVerificado.length ? (
            d.contextoVerificado.map((e) => (
              <article key={e.id}>
                <span className="grupo-eyebrow">
                  {e.cidade} · referência {e.referencia}
                </span>
                <h3>{e.titulo}</h3>
                <p>{e.fato}</p>
                <p>{e.uso}</p>
                <p className="grupo-ajuda">{e.limite}</p>
                <small>
                  Publicação: {e.publicadoEm} · conferência: {e.consultadoEm}
                </small>
                <p>
                  <a href={e.url} target="_blank" rel="noreferrer">
                    Abrir evidência<span className="ict-sr"> {e.titulo}</span>
                  </a>
                </p>
              </article>
            ))
          ) : (
            <p>Sem evidência editorial verificada para este município nesta pesquisa.</p>
          )}
        </div>
      </section>
    </>
  );
}
