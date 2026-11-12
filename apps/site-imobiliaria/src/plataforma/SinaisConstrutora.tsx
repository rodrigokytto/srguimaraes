import { useState } from "react";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, SITE } from "../lib/api";
import ProjetosPublicos from "./ProjetosPublicos";

type Dados = Awaited<ReturnType<typeof api.construtora.inteligencia.query>>;
const nomes = {
  ibge: "Censo IBGE",
  sinapi: "SINAPI MT",
  pncp: "Editais PNCP",
  obrasgov: "Obrasgov",
  contratos: "Contratos PNCP",
  pca: "Planejamento PCA",
  transferegov: "Propostas Transferegov",
};
const data = (s: string | null) =>
  s ? new Date(s).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" }) : "Ainda não coletado";
const reais = (v: number | null) =>
  v === null ? "Não informado" : v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export default function SinaisConstrutora({ dados: d, recarregar }: { dados: Dados; recarregar: () => void }) {
  const ambiente = useAmbiente();
  const [ocupado, setOcupado] = useState<string | null>(null),
    [mensagem, setMensagem] = useState("");
  const [pagina, setPagina] = useState(0);
  const s = d.sinais;
  async function atualizar(fonte: keyof typeof nomes, continuar = false) {
    setOcupado(fonte);
    setMensagem("");
    try {
      const r = await api.leiloes.mercado.sinaisConstrutora.atualizar.mutate({
        site: SITE,
        fonte,
        continuar,
        confirmado: true,
      });
      setMensagem(
        r.fontes[fonte]?.estado === "sucesso"
          ? r.fontes[fonte]?.parcial
            ? `${nomes[fonte]}: lote salvo com cobertura parcial.`
            : `${nomes[fonte]}: coleta concluída no recorte consultado.`
          : `${nomes[fonte]} indisponível nesta tentativa. A última coleta válida foi preservada.`,
      );
      recarregar();
    } catch {
      setMensagem("Não foi possível atualizar. Confira sua permissão e tente novamente.");
    } finally {
      setOcupado(null);
    }
  }
  const paginaAtual = Math.min(pagina, Math.max(0, Math.ceil(s.editais.length / 10) - 1));
  return (
    <section className="grupo-cartao" aria-label="Fontes públicas integradas">
      <h2>Dados públicos para decisões</h2>
      <p>
        Atualização por fonte para os oito municípios. Censo e custos usam referência própria; editais cobrem prazos dos
        próximos 90 dias. As datas abaixo estão no horário de Mato Grosso.
      </p>
      <p>
        Continuar coleta preserva o lote anterior e avança nas pendências conhecidas. Coletar inicia um novo ciclo; após
        sucesso, substitui o ciclo anterior. A conclusão cobre somente o recorte consultado na fonte.
      </p>
      <div className="ict-estudos">
        {s.fontes.map((f) => (
          <article key={f.id}>
            <h3>{nomes[f.id]}</h3>
            <p>
              <strong>
                {f.estado === "pendente"
                  ? "Aguardando primeira coleta"
                  : f.estado === "falha"
                    ? "Última tentativa sem sucesso"
                    : f.parcial
                      ? "Coleta parcial"
                      : "Coleta concluída"}
              </strong>
            </p>
            <p>Último sucesso: {data(f.coletadoEm)}</p>
            {f.tentativaEm && <small>Última tentativa: {data(f.tentativaEm)}</small>}
            {f.desatualizada && f.coletadoEm && <p role="note">Atualização recomendada antes de decidir.</p>}
            {f.parcial && (
              <p>
                Cobertura parcial por limites de páginas, projetos ou detalhes indisponíveis. A lista não cobre todas as
                respostas do portal.
              </p>
            )}
            {f.progresso && (
              <p>
                {f.progresso.concluidos}{" "}
                {f.progresso.tipo === "projetos" ? "projetos detalhados" : "páginas consultadas"} ·{" "}
                {f.progresso.pendentes} pendentes conhecidos. Ciclo iniciado em {data(f.progresso.iniciadoEm)}.
              </p>
            )}
            {f.podeContinuar && temPermissao(ambiente, "integracoes.verificar") && (
              <button type="button" disabled={!!ocupado} onClick={() => atualizar(f.id, true)}>
                Continuar coleta {nomes[f.id]}
              </button>
            )}
            {temPermissao(ambiente, "integracoes.verificar") && (
              <button type="button" disabled={!!ocupado} onClick={() => atualizar(f.id)}>
                {ocupado === f.id ? "Consultando fonte…" : `Coletar ${nomes[f.id]}`}
              </button>
            )}
            {!!f.historico.length && (
              <details>
                <summary>Histórico de tentativas</summary>
                <ul>
                  {f.historico.map((h) => (
                    <li key={`${h.em}-${h.estado}`}>
                      {data(h.em)} ·{" "}
                      {h.estado === "sucesso"
                        ? `${h.quantidade} registros${h.parcial ? "; parcial" : ""}`
                        : "falha; dados preservados"}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </article>
        ))}
      </div>
      {mensagem && <p role="status">{mensagem}</p>}
      <ProjetosPublicos projetos={s.projetos} />
      <h3>População residente · Censo 2022</h3>
      <p>Base territorial histórica. Não representa população atual, famílias compradoras ou demanda contratada.</p>
      {s.populacao.length ? (
        <div className="ict-tabela">
          <table>
            <thead>
              <tr>
                <th scope="col">Município</th>
                <th scope="col">Habitantes</th>
                <th scope="col">Referência</th>
              </tr>
            </thead>
            <tbody>
              {s.populacao.map((p) => (
                <tr key={p.codigoIbge}>
                  <th scope="row">{p.cidade}</th>
                  <td>{p.habitantes.toLocaleString("pt-BR")}</td>
                  <td>
                    <a href={p.url} target="_blank" rel="noreferrer">
                      Censo {p.referencia}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>População ainda sem coleta válida para este recorte.</p>
      )}
      <h3>Custo de construção · Mato Grosso</h3>
      {s.custo ? (
        <p>
          <strong>{reais(s.custo.valorM2)} / m²</strong> · referência {s.custo.referencia} · variação em 12 meses:{" "}
          {s.custo.variacao12mPct === null ? "não informada" : `${s.custo.variacao12mPct.toLocaleString("pt-BR")}%`}.{" "}
          <a href={s.custo.url} target="_blank" rel="noreferrer">
            Consultar SINAPI
          </a>
        </p>
      ) : (
        <p>Sem referência persistida. Use a coleta SINAPI acima.</p>
      )}
      <p>
        Custo médio estadual, sem terreno, BDI e condições específicas da obra. Comparar com orçamento e compras
        próprias.
      </p>
      <h3>Oportunidades de engenharia · PNCP</h3>
      <p>
        Triagem por palavras do objeto; confirmar escopo, habilitação e prazo no edital. O município identifica a
        unidade compradora e pode diferir do local da obra. Valores são estimados, sem receita garantida.
      </p>
      {s.editais.length ? (
        <>
          <p>
            {s.editais.length} propostas com prazo futuro na última coleta; {s.prazosEncerrados} registros vencidos
            ocultados.
          </p>
          <div className="ict-tabela">
            <table>
              <thead>
                <tr>
                  <th scope="col">Município / órgão</th>
                  <th scope="col">Objeto</th>
                  <th scope="col">Valor estimado</th>
                  <th scope="col">Prazo / fonte</th>
                </tr>
              </thead>
              <tbody>
                {s.editais.slice(paginaAtual * 10, paginaAtual * 10 + 10).map((e) => (
                  <tr key={e.id}>
                    <td>
                      {e.cidade}
                      <small>{e.orgao}</small>
                    </td>
                    <td>
                      {e.objeto}
                      <small>{e.modalidade}</small>
                    </td>
                    <td>{reais(e.valorEstimado)}</td>
                    <td>
                      {data(e.encerraEm)}
                      <p>
                        <a href={e.url} target="_blank" rel="noreferrer">
                          Abrir edital
                        </a>
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="ict-filtros">
            <button type="button" disabled={!paginaAtual} onClick={() => setPagina(paginaAtual - 1)}>
              Editais anteriores
            </button>
            <span>
              Página {paginaAtual + 1} de {Math.ceil(s.editais.length / 10)}
            </span>
            <button
              type="button"
              disabled={(paginaAtual + 1) * 10 >= s.editais.length}
              onClick={() => setPagina(paginaAtual + 1)}
            >
              Próximos editais
            </button>
          </div>
        </>
      ) : (
        <p>
          {s.fontes.find((f) => f.id === "pncp")?.coletadoEm
            ? "Nenhum edital com prazo futuro no recorte coletado. Isso não comprova ausência de oportunidades no mercado."
            : "Ainda não há coleta válida do PNCP para avaliar oportunidades."}
        </p>
      )}
    </section>
  );
}
