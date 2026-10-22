import { Check, Clock, Pencil, X } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { api, SITE } from "../../lib/api";
import { useCarregar } from "../../lib/marca";
import { Carregando, Erro } from "../comum";
import { DiffTexto, dataHora, quem, Selo, useAcao } from "./base";

type Item = Awaited<ReturnType<typeof api.ia.aprovacoes.listar.query>>[number];

const TIPO: Record<Item["tipo"], string> = {
  aprendizado: "Aprendizado",
  acao_agente: "Ação de agente",
  resposta_ia: "Resposta de IA",
};
const STATUS: Record<Item["status"], string> = {
  pendente: "Pendente",
  aprovado: "Aprovado",
  editado: "Aprovado com edição",
  rejeitado: "Rejeitado",
};

function Cartao({ item, aoDecidir }: { item: Item; aoDecidir: () => void }) {
  const [modo, setModo] = useState<"nada" | "editar" | "rejeitar">("nada");
  const [texto, setTexto] = useState(item.depois ?? item.antes ?? "");
  const [motivo, setMotivo] = useState("");
  const a = useAcao();
  const decidir = (acao: "aprovar" | "editar" | "rejeitar") =>
    void a
      .executar(() =>
        api.ia.aprovacoes.decidir.mutate({
          id: item.id,
          acao,
          ...(acao === "rejeitar" ? { motivo } : {}),
          ...(acao === "editar" ? { texto } : {}),
        }),
      )
      .then((r) => r && aoDecidir());
  const pendente = item.status === "pendente";
  return (
    <article className="cer-aprovacao">
      <div className="grupo-topo">
        <h3>{item.titulo}</h3>
        <span className="cer-selos">
          <Selo>{TIPO[item.tipo]}</Selo>
          {pendente ? (
            item.vencido ? (
              <Selo tipo="alerta">
                <Clock aria-hidden="true" size={12} /> prazo vencido
              </Selo>
            ) : (
              <Selo tipo="aviso">
                <Clock aria-hidden="true" size={12} /> até {dataHora(item.prazoEm)}
              </Selo>
            )
          ) : (
            <Selo tipo={item.status === "rejeitado" ? "alerta" : "ok"}>{STATUS[item.status]}</Selo>
          )}
        </span>
      </div>
      <p className="grupo-ajuda">
        Pedido por {item.origem} em {dataHora(item.criadoEm)}
      </p>
      {item.evidencias.length > 0 && (
        <ul className="cer-evidencias" aria-label="Evidências">
          {item.evidencias.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
      {item.antes !== undefined && item.depois !== undefined ? (
        <DiffTexto antes={item.antes} depois={item.depois} rotulos={["antes", "depois"]} />
      ) : (
        (item.antes ?? item.depois) && <div className="cer-resposta">{item.antes ?? item.depois}</div>
      )}
      {a.avisos}
      {pendente && modo === "editar" && (
        <label className="cer-campo">
          Texto que vai valer
          <textarea rows={4} value={texto} onChange={(e) => setTexto(e.target.value)} />
        </label>
      )}
      {pendente && modo === "rejeitar" && (
        <label className="cer-campo">
          Motivo da rejeição (obrigatório)
          <input value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={500} />
        </label>
      )}
      {pendente && (
        <div className="grupo-acoes">
          {modo === "nada" && (
            <>
              <button type="button" className="plat-botao peq" disabled={a.ocupado} onClick={() => decidir("aprovar")}>
                <Check aria-hidden="true" /> Aprovar
              </button>
              <button type="button" className="plat-botao sec peq" onClick={() => setModo("editar")}>
                <Pencil aria-hidden="true" /> Editar
              </button>
              <button type="button" className="plat-botao sec peq" onClick={() => setModo("rejeitar")}>
                <X aria-hidden="true" /> Rejeitar
              </button>
            </>
          )}
          {modo === "editar" && (
            <button
              type="button"
              className="plat-botao peq"
              disabled={a.ocupado || texto.trim().length < 3}
              onClick={() => decidir("editar")}
            >
              Aprovar com esta edição
            </button>
          )}
          {modo === "rejeitar" && (
            <button
              type="button"
              className="plat-botao peq"
              disabled={a.ocupado || motivo.trim().length < 5}
              onClick={() => decidir("rejeitar")}
            >
              Confirmar rejeição
            </button>
          )}
          {modo !== "nada" && (
            <button type="button" className="plat-botao sec peq" onClick={() => setModo("nada")}>
              Cancelar
            </button>
          )}
        </div>
      )}
      <details>
        <summary>Trilha de auditoria</summary>
        <ol>
          {item.auditoria.map((x, i) => (
            <li key={`${x.em}-${i.toString()}`}>
              {dataHora(x.em)} · {quem(x.por)} · {x.acao}
              {x.detalhe && ` · ${x.detalhe}`}
            </li>
          ))}
        </ol>
      </details>
    </article>
  );
}

export function Aprovacoes() {
  const [historico, setHistorico] = useState(false);
  const r = useCarregar(async () => {
    const [itens, automacao] = await Promise.all([
      api.ia.aprovacoes.listar.query(historico ? {} : { status: ["pendente"] }),
      // Etapas do mod-automacao que esperam aprovação: decididas pelo próprio módulo.
      api.automacao.resumo.query({ site: SITE }).catch(() => null),
    ]);
    return { itens, automacao };
  }, [historico]);
  const a = useAcao();
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Carregando a caixa de aprovações…" />;
  const etapas = r.dados.automacao?.execucoes.filter((j) => j.estado === "aguardando_aprovacao") ?? [];
  return (
    <div className="otica-grade">
      <fieldset className="plat-filtros cer-grupo">
        <legend className="so-leitor">Mostrar</legend>
        <button type="button" aria-pressed={!historico} onClick={() => setHistorico(false)}>
          Pendentes
        </button>
        <button type="button" aria-pressed={historico} onClick={() => setHistorico(true)}>
          Todos, com histórico
        </button>
      </fieldset>
      <section className="grupo-cartao" aria-labelledby="cer-caixa">
        <h2 id="cer-caixa">Aprendizados, ações de agentes e respostas</h2>
        <p className="grupo-ajuda">
          Nada vale antes de uma pessoa decidir. Item vencido continua pendente: o prazo não aprova sozinho. Evidências
          e textos chegam com dado pessoal mascarado.
        </p>
        {r.dados.itens.length === 0 ? (
          <p className="grupo-ajuda">Caixa vazia.</p>
        ) : (
          r.dados.itens.map((i) => <Cartao key={i.id} item={i} aoDecidir={r.recarregar} />)
        )}
      </section>
      <section className="grupo-cartao" aria-labelledby="cer-etapas">
        <h2 id="cer-etapas">Etapas de automação aguardando aprovação</h2>
        {r.dados.automacao === null ? (
          <p className="grupo-ajuda">Sem acesso às automações neste perfil.</p>
        ) : etapas.length === 0 ? (
          <p className="grupo-ajuda">Nenhuma etapa parada esperando aprovação.</p>
        ) : (
          <>
            {a.avisos}
            <ul className="cer-lista">
              {etapas.map((j) => (
                <li key={j.id}>
                  <strong>{r.dados?.automacao?.fluxos.find((f) => f.id === j.fluxoId)?.nome ?? j.fluxoId}</strong> ·
                  etapa {j.passo + 1} · desde {dataHora(j.criadaEm)}
                  <div className="grupo-acoes">
                    <button
                      type="button"
                      className="plat-botao peq"
                      disabled={a.ocupado || !r.dados?.automacao?.podeAprovar}
                      onClick={() =>
                        void a
                          .executar(() => api.automacao.aprovar.mutate({ site: SITE, id: j.id }), "Etapa aprovada.")
                          .then(() => r.recarregar())
                      }
                    >
                      <Check aria-hidden="true" /> Aprovar esta etapa
                    </button>
                    <Link to="/plataforma/automacoes">Ver resultados e histórico</Link>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
