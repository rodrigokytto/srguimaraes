import { useState } from "react";
import { Link } from "react-router-dom";
import { ContextoAtendimento } from "./ContextoAtendimento";
import type { Plataforma } from "./comum";

type DecisoesHoje = Plataforma["hoje"]["decisoes"];

export function Decisoes({ dados }: { dados: DecisoesHoje }) {
  const [aberto, setAberto] = useState<string | null>(null);
  const [urgencia, setUrgencia] = useState("todas");
  const [atribuicao, setAtribuicao] = useState("todas");
  if (!dados)
    return (
      <section className="plat-decisoes">
        <h2>Próximas ações</h2>
        <p>A leitura dos pedidos é necessária para consultar as prioridades.</p>
      </section>
    );
  const itens = dados.itens.filter(
    (i) => (urgencia !== "alta" || i.urgencia === "alta") && (atribuicao !== "sem" || !i.responsavelId),
  );
  return (
    <section className="plat-decisoes" aria-labelledby="titulo-decisoes">
      <div className="plat-decisoes-topo">
        <div>
          <span className="plat-etiqueta">Central de decisões</span>
          <h2 id="titulo-decisoes">O próximo passo está aqui.</h2>
          <p>Prioridades calculadas com os registros da imobiliária. Nenhuma mensagem é enviada por esta fila.</p>
        </div>
        <div className="plat-decisoes-filtros">
          <label>
            Prioridade
            <select value={urgencia} onChange={(e) => setUrgencia(e.target.value)}>
              <option value="todas">Todas</option>
              <option value="alta">Atenção imediata</option>
            </select>
          </label>
          <label>
            Atribuição
            <select value={atribuicao} onChange={(e) => setAtribuicao(e.target.value)}>
              <option value="todas">Todos os responsáveis</option>
              <option value="sem">Sem responsável</option>
            </select>
          </label>
        </div>
      </div>
      <p className="plat-decisoes-nota" role="status">
        {itens.length} exibidos de {dados.total} prioridades · cálculo às{" "}
        {new Date(dados.calculadoEm).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
        {dados.total > dados.itens.length ? " · filtros aplicados aos 50 primeiros registros" : ""}
      </p>
      {itens.length ? (
        <ol className="plat-decisoes-lista">
          {itens.map((i, n) => (
            <li key={i.pedidoId} className={i.urgencia === "alta" ? "urgente" : ""}>
              <span className="plat-decisao-ordem" aria-hidden="true">
                {n + 1}
              </span>
              <div className="plat-decisao-texto">
                <div>
                  <span className="plat-etiqueta">{i.protocolo}</span>
                  {i.urgencia === "alta" && <span className="plat-etiqueta aviso">Atenção imediata</span>}
                </div>
                <h3>{i.motivo}</h3>
                <p>{i.evidencia}</p>
                <small>
                  {i.responsavelId
                    ? `Responsável cadastrado: ${i.responsavelId}`
                    : "Sem responsável · atribua no pedido"}
                </small>
              </div>
              <Link
                className="plat-botao sec"
                to={`/plataforma/pedidos?id=${encodeURIComponent(i.pedidoId)}`}
                state={{ voltar: "/plataforma/" }}
              >
                {i.acao} →
              </Link>
              <button
                type="button"
                className="plat-botao sec"
                aria-expanded={aberto === i.pedidoId}
                aria-controls={`contexto-${i.pedidoId}`}
                onClick={() => setAberto(aberto === i.pedidoId ? null : i.pedidoId)}
              >
                {aberto === i.pedidoId ? "Fechar contexto" : "Preparar atendimento"}
              </button>
              {aberto === i.pedidoId && (
                <div id={`contexto-${i.pedidoId}`} className="plat-decisao-contexto">
                  <ContextoAtendimento key={i.pedidoId} pedidoId={i.pedidoId} />
                </div>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <div className="plat-vazio">
          {dados.total
            ? "Nenhuma prioridade corresponde a estes filtros."
            : "Nenhum pedido requer uma próxima ação pelas regras atuais. Novos pedidos do portal aparecerão aqui."}
        </div>
      )}
      <details className="plat-decisoes-nota">
        <summary>Como esta fila decide a ordem?</summary>
        <p>
          Primeiro: próximas ações com prazo vencido, definido pela equipe. Em seguida: pedidos novos com 2 horas
          corridas ou mais. Ações com vencimento hoje são consideradas no fuso de Cuiabá. Depois: propostas sem
          atualização há 48 horas, visitas em atendimento sem confirmação, novos pedidos recentes, acompanhamentos sem
          atualização há 48 horas e pedidos sem responsável. Empates seguem a criação mais antiga. Uma prioridade por
          pedido; encerrados ficam fora. Estas regras não estimam chance de venda. Atualização de cadastro não comprova
          contato.
        </p>
      </details>
    </section>
  );
}
