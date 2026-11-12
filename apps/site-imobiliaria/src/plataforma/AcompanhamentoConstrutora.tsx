import { useState } from "react";
import type { api } from "../lib/api";

type Dados = Awaited<ReturnType<typeof api.construtora.inteligencia.query>>;
const tipos = {
  prazo: "Prazo de edital",
  etapa: "Etapa declarada",
  execucao: "Atualização da execução",
  vigencia: "Vigência prevista",
  planejamento: "Planejamento futuro",
};
const data = (valor: string | null) =>
  !valor
    ? "Não informada"
    : valor.length === 10
      ? valor.split("-").reverse().join("/")
      : new Date(valor).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" });
export default function AcompanhamentoConstrutora({ dados: d }: { dados: Dados }) {
  const [tipo, setTipo] = useState(""),
    [pagina, setPagina] = useState(0);
  const [fonte, setFonte] = useState("");
  const fontes = [...new Set(d.acompanhamento.map((item) => item.fonte))].sort();
  const itens = d.acompanhamento.filter((i) => (!tipo || i.tipo === tipo) && (!fonte || i.fonte === fonte));
  const pendentesAtualizacao = itens.filter((item) => item.confirmarAtualidade).length;
  const atual = Math.min(pagina, Math.max(0, Math.ceil(itens.length / 8) - 1));
  return (
    <section className="grupo-cartao" aria-label="Prioridades de acompanhamento">
      <h2>O que acompanhar agora</h2>
      <p>
        Triagem dos registros coletados: prazos de editais primeiro, conferência de situação depois e planejamento
        futuro em seguida. Dentro de cada grupo, a data mais antiga aparece primeiro. Cada item mantém sua evidência e
        ação sugerida.
      </p>
      <details>
        <summary>Entender os critérios</summary>
        <p>
          Editais: encerramento nos próximos 15 dias. Obrasgov: etapa paralisada ou inacabada, ou execução sem
          referência ou há mais de 90 dias. Contratos: fim previsto de vigência anterior a hoje. PCA: contratação
          desejada nos próximos 180 dias. Etapas são as declaradas na fonte; confirme antes de agir. Um registro pode
          gerar mais de uma verificação.
        </p>
        <p>
          Coleta de editais com mais de um dia e projetos com mais de 30 dias recebem indicação de atualização. A coleta
          recente não altera a data de execução declarada. Horário de Mato Grosso.
        </p>
      </details>
      <label>
        Critério de acompanhamento
        <select
          aria-label="Critério de acompanhamento"
          value={tipo}
          onChange={(e) => {
            setTipo(e.target.value);
            setPagina(0);
          }}
        >
          <option value="">Todos os critérios</option>
          {Object.entries(tipos).map(([id, nome]) => (
            <option key={id} value={id}>
              {nome}
            </option>
          ))}
        </select>
      </label>
      <label>
        Fonte de acompanhamento
        <select
          value={fonte}
          onChange={(e) => {
            setFonte(e.target.value);
            setPagina(0);
          }}
        >
          <option value="">Todas as fontes</option>
          {fontes.map((nome) => (
            <option key={nome} value={nome}>
              {nome}
            </option>
          ))}
        </select>
      </label>
      <p>
        {itens.length} verificações sugeridas no recorte selecionado.
        {pendentesAtualizacao > 0 && ` ${pendentesAtualizacao} com coleta a atualizar antes de decidir.`}
      </p>
      <div className="ict-estudos">
        {itens.slice(atual * 8, atual * 8 + 8).map((i) => (
          <article key={i.id}>
            <strong>
              {i.prioridade} · {tipos[i.tipo]}
            </strong>
            <h3>{i.titulo}</h3>
            <p>
              {i.cidades.join(" · ")} · {i.fonte}
            </p>
            <p>
              {i.motivo} Referência: {data(i.data)}.
            </p>
            <p>
              <strong>Próxima ação:</strong> {i.acao}
            </p>
            <small>Observado em: {data(i.observadoEm)}</small>
            {i.confirmarAtualidade && <p>Atualizar a fonte antes de decidir.</p>}
            <p>
              <a href={i.url} target="_blank" rel="noreferrer">
                Conferir evidência oficial
              </a>
            </p>
          </article>
        ))}
      </div>
      {!itens.length && <p>Nenhum registro coletado atende a este critério. Confira a cobertura das fontes abaixo.</p>}
      {itens.length > 8 && (
        <div className="ict-filtros">
          <button type="button" disabled={!atual} onClick={() => setPagina(atual - 1)}>
            Verificações anteriores
          </button>
          <span>
            Página {atual + 1} de {Math.ceil(itens.length / 8)}
          </span>
          <button type="button" disabled={(atual + 1) * 8 >= itens.length} onClick={() => setPagina(atual + 1)}>
            Próximas verificações
          </button>
        </div>
      )}
    </section>
  );
}
