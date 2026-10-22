import { useState } from "react";
import { Link } from "react-router-dom";
import { api, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";

export function ContextoAtendimento({ pedidoId }: { pedidoId: string }) {
  const r = useCarregar(
    () => api.imobiliaria.admin.plataforma.contextoPedido.query({ site: SITE, id: pedidoId }),
    [pedidoId],
  );
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Reunindo os registros e conferindo opções no acervo…" />;
  return <FichaContexto dados={r.dados} />;
}
function FichaContexto({
  dados: d,
}: {
  dados: Awaited<ReturnType<typeof api.imobiliaria.admin.plataforma.contextoPedido.query>>;
}) {
  const [texto, setTexto] = useState(d.rascunho);
  const [aviso, setAviso] = useState("");
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto);
      setAviso("Rascunho copiado. Nenhuma mensagem foi enviada.");
    } catch {
      setAviso("Não foi possível copiar. Selecione e copie o texto no campo abaixo.");
    }
  };
  return (
    <section className="plat-contexto" aria-label={`Preparar atendimento ${d.pedido.protocolo}`}>
      <h3>Prepare o atendimento de {d.pedido.nome}</h3>
      <p>{d.criterio}</p>
      {d.requisitos.length > 0 && (
        <div className="plat-contexto-requisitos">
          <strong>Critérios informados pelo cliente</strong>
          <ul>
            {d.requisitos.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="plat-contexto-colunas">
        <div>
          <h4>Opções para conferir ({d.totalCompativeis})</h4>
          {d.opcoes.length ? (
            <ul>
              {d.opcoes.map((i) => (
                <li key={i.id}>
                  <Link to={`/plataforma/imoveis/${i.id}`}>
                    <strong>
                      {i.codigo} · {i.titulo}
                    </strong>
                  </Link>
                  <p>
                    {i.finalidade ? `${i.finalidade} · ` : "Finalidade a confirmar · "}
                    {i.preco === null
                      ? "Preço a confirmar"
                      : i.preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </p>
                  <ul>
                    {i.motivos.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                  <small>
                    Cadastro atualizado em {new Date(i.atualizadoEm).toLocaleDateString("pt-BR")}. Confirme
                    disponibilidade.
                  </small>
                </li>
              ))}
            </ul>
          ) : (
            <p>
              Nenhuma opção elegível com os critérios atuais. Revise o perfil com o cliente; os filtros não foram
              ampliados automaticamente.
            </p>
          )}
          {d.totalCompativeis > d.opcoes.length && <p>Mostrando as primeiras {d.opcoes.length} opções.</p>}
        </div>
        <div>
          <h4>Pedidos com o mesmo telefone ({d.totalHistorico})</h4>
          <p className="plat-decisoes-nota">
            Registros do mesmo negócio; telefone compartilhado não comprova identidade. Este resumo não é um histórico
            de conversas.
          </p>
          <ol>
            {d.historico.map((h) => (
              <li key={h.id}>
                <Link to={`/plataforma/pedidos?id=${h.id}`} state={{ voltar: "/plataforma/" }}>
                  {h.protocolo}
                </Link>
                <p>
                  {h.tipo} · {h.status.replaceAll("_", " ")}
                  {h.imovelCodigo ? ` · ${h.imovelCodigo}` : ""}
                </p>
                <small>
                  Criado em {new Date(h.criadoEm).toLocaleDateString("pt-BR")}; atualizado em{" "}
                  {new Date(h.atualizadoEm).toLocaleDateString("pt-BR")}.
                </small>
              </li>
            ))}
          </ol>
          {d.totalHistorico > d.historico.length && <p>Mostrando os 20 registros mais recentes.</p>}
        </div>
      </div>
      <label htmlFor={`rascunho-${d.pedido.id}`}>
        <strong>Rascunho para revisar</strong>
      </label>
      <textarea
        id={`rascunho-${d.pedido.id}`}
        rows={5}
        maxLength={6000}
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value);
          setAviso("");
        }}
      />
      <button className="plat-botao sec" type="button" onClick={copiar} disabled={!texto.trim()}>
        Copiar rascunho
      </button>
      <p role="status">{aviso}</p>
      <small>
        Texto montado com os registros disponíveis, sem modelo de IA. Edições ficam apenas nesta tela e não são salvas.
      </small>
    </section>
  );
}
