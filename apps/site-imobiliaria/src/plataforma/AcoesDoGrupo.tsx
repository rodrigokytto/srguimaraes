import type { AppRouter } from "@plataforma/api/catalogo";
import type { inferRouterInputs, inferRouterOutputs } from "@trpc/server";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro } from "../lib/api";
import { useCarregar, useSite } from "../lib/marca";
import { Carregando, Erro } from "./comum";
import { DistribuicaoAcoes } from "./DistribuicaoAcoes";

type Motivo = inferRouterInputs<AppRouter>["crm"]["comercial"]["comandar"]["motivo"];
type Painel = inferRouterOutputs<AppRouter>["crm"]["comercial"]["painel"];

function Fila({ empresaId }: { empresaId: string }) {
  const [filtro, setFiltro] = useState("todos");
  const [motivos, setMotivos] = useState<Record<string, Motivo | "">>({});
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState("");
  const [conversa, setConversa] = useState<string | null>(null);
  const [ativaPretendida, setAtivaPretendida] = useState<boolean | null>(null);
  const ambiente = useAmbiente();
  const editar = temPermissao(ambiente, "crm.comercial.gravar");
  const distribuicao = useCarregar(() => api.crm.comercial.distribuicao.query({ empresaId }), [empresaId]);
  const r = useCarregar(
    () =>
      api.crm.comercial.painel.query({
        empresaId,
        semResponsavel: filtro === "sem",
        ...(filtro !== "todos" && filtro !== "sem" ? { responsavelId: filtro } : {}),
      }),
    [empresaId, filtro],
  );
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") r.recarregar();
    }, 60000);
    return () => window.clearInterval(timer);
  }, [r.recarregar]);
  useEffect(() => {
    if (ativaPretendida !== null && r.dados?.ativa === ativaPretendida) setAtivaPretendida(null);
  }, [ativaPretendida, r.dados?.ativa]);
  function configurar(ativa: boolean) {
    setAtivaPretendida(ativa);
    return executar(async () => {
      try {
        await api.crm.comercial.configurar.mutate({ empresaId, ativa, confirmado: true });
      } catch (erro) {
        setAtivaPretendida(null);
        throw erro;
      }
    });
  }
  async function executar(operacao: () => Promise<unknown>) {
    if (ocupado) return;
    setOcupado(true);
    setAviso("");
    setConversa(null);
    try {
      await operacao();
      r.recarregar();
    } catch (erro) {
      setAviso(mensagemErro(erro));
    } finally {
      setOcupado(false);
    }
  }
  function decidir(a: Painel["acoes"][number], acao: "concluir" | "adiar" | "descartar") {
    const motivo = acao === "concluir" ? "acao_realizada" : acao === "adiar" ? "retomar_depois" : motivos[a.id];
    if (!motivo) {
      setAviso("Escolha o motivo do descarte.");
      return;
    }
    return executar(() =>
      api.crm.comercial.comandar.mutate({
        empresaId,
        id: a.id,
        versao: a.versao,
        chave: crypto.randomUUID(),
        acao,
        motivo,
        ...(acao === "adiar" ? { ate: new Date(Date.now() + 86400000).toISOString() } : {}),
      }),
    );
  }
  return (
    <>
      <DistribuicaoAcoes empresaId={empresaId} />
      <div className="plat-acoes">
        <label>
          Atribuição{" "}
          <select value={filtro} onChange={(e) => setFiltro(e.target.value)}>
            <option value="todos">Equipe</option>
            <option value="sem">Sem responsável</option>
            {r.dados?.usuarioId && <option value={r.dados.usuarioId}>Minhas ações</option>}
            {r.dados?.responsaveis
              .filter((p) => p.id !== r.dados?.usuarioId)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                </option>
              ))}
          </select>
        </label>
        {editar && (
          <button
            className="plat-botao sec"
            type="button"
            disabled={ocupado}
            onClick={() => executar(() => api.crm.comercial.atualizar.mutate({ empresaId }))}
          >
            {ocupado ? "Atualizando…" : "Reavaliar fontes"}
          </button>
        )}
      </div>
      {aviso && <p role="status">{aviso}</p>}
      {conversa && (
        <Link className="plat-botao" to={`/plataforma/atendimento?conversa=${encodeURIComponent(conversa)}`}>
          Revisar template no atendimento
        </Link>
      )}
      {r.erro ? (
        <Erro mensagem={r.erro} tentar={r.recarregar} />
      ) : !r.dados ? (
        <Carregando texto="Consultando ações comerciais…" />
      ) : (
        <>
          {temPermissao(ambiente, "crm.comercial.configurar") && (
            <label>
              <input
                type="checkbox"
                checked={ativaPretendida ?? r.dados.ativa}
                disabled={ocupado || r.carregando}
                onChange={(e) => configurar(e.currentTarget.checked)}
              />{" "}
              Reavaliação automática desta empresa
            </label>
          )}
          {!r.dados.ativa && <p role="status">Automação comercial pausada. O histórico foi preservado.</p>}
          <p role="status">
            {r.dados.totalElegiveis} elegíveis · {r.dados.metricas.concluidas} concluídas · {r.dados.metricas.adiadas}{" "}
            adiadas · {r.dados.metricas.descartadas} descartadas
          </p>
          <p>{r.dados.aviso}</p>
          {!r.dados.acoes.length ? (
            <p>Nenhuma ação elegível nesta seleção. Reavalie as fontes para verificar os registros atuais.</p>
          ) : (
            <ol className="plat-decisoes-lista">
              {r.dados.acoes.map((a, indice) => (
                <li key={a.id} className={a.atrasada ? "urgente" : ""}>
                  <span className="plat-decisao-ordem" aria-hidden="true">
                    {indice + 1}
                  </span>
                  <div className="plat-decisao-texto">
                    {temPermissao(ambiente, "crm.comercial.configurar") && (
                      <label>
                        Responsável pela ação
                        <select
                          aria-label={`Responsável pela ação ${indice + 1}`}
                          value={a.responsavelId ?? ""}
                          disabled={ocupado}
                          onChange={(e) => {
                            const responsavelId = e.target.value;
                            if (responsavelId)
                              void executar(() =>
                                api.crm.comercial.atribuir.mutate({
                                  empresaId,
                                  id: a.id,
                                  versao: a.versao,
                                  responsavelId,
                                  chave: crypto.randomUUID(),
                                }),
                              );
                          }}
                        >
                          <option value="">Sem responsável</option>
                          {distribuicao.dados?.participantes.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.nome}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    <h3>{a.titulo}</h3>
                    {a.evidencia && (
                      <p>
                        <strong>
                          {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                            a.evidencia.precoCentavos / 100,
                          )}
                        </strong>{" "}
                        · preço {a.evidencia.natureza === "tabela" ? "de tabela" : "anunciado"} · observado em{" "}
                        {new Date(a.evidencia.observadoEm).toLocaleDateString("pt-BR")}.{" "}
                        <a href={a.evidencia.link} target="_blank" rel="noreferrer">
                          Conferir oferta na origem
                        </a>
                      </p>
                    )}

                    <ul>
                      {a.motivos.map((m) => (
                        <li key={m}>{m}</li>
                      ))}
                    </ul>
                    <p>
                      <small>
                        Origem: {a.origem} · versão {a.versao}
                      </small>
                    </p>
                    <div className="plat-acoes">
                      <Link
                        className="plat-botao sec"
                        to={
                          a.classe === "revisar_cadastro"
                            ? a.itemId
                              ? `/plataforma/imoveis/${a.itemId}`
                              : "/plataforma/agentes"
                            : a.origem === "otica"
                              ? "/plataforma/otica"
                              : `/plataforma/pedidos?id=${encodeURIComponent(a.referenciaId)}`
                        }
                      >
                        Abrir registro
                      </Link>
                      {temPermissao(ambiente, "canais.atender") && (
                        <button
                          type="button"
                          className="plat-botao sec"
                          disabled={ocupado}
                          onClick={() =>
                            executar(async () => {
                              const contato = await api.crm.comercial.prepararContato.mutate({
                                empresaId,
                                id: a.id,
                                versao: a.versao,
                              });
                              setAviso(contato.motivo);
                              setConversa(contato.disponivel ? (contato.conversaId ?? null) : null);
                            })
                          }
                        >
                          Preparar WhatsApp
                        </button>
                      )}
                      {editar && (
                        <>
                          <button
                            type="button"
                            className="plat-botao"
                            disabled={ocupado}
                            onClick={() => decidir(a, "concluir")}
                          >
                            Concluir ação
                          </button>
                          <button
                            type="button"
                            className="plat-botao sec"
                            disabled={ocupado}
                            onClick={() => decidir(a, "adiar")}
                          >
                            Adiar 1 dia
                          </button>
                          <label>
                            Motivo do descarte{" "}
                            <select
                              value={motivos[a.id] ?? ""}
                              onChange={(e) => setMotivos((v) => ({ ...v, [a.id]: e.target.value as Motivo }))}
                            >
                              <option value="">Selecione</option>
                              <option value="sem_interesse">Sem interesse</option>
                              <option value="dados_incorretos">Dados incorretos</option>
                              <option value="duplicada">Duplicada</option>
                              <option value="fora_do_perfil">Fora do perfil</option>
                            </select>
                          </label>
                          <button
                            type="button"
                            className="plat-botao sec"
                            disabled={ocupado || !motivos[a.id]}
                            onClick={() => decidir(a, "descartar")}
                          >
                            Descartar
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
          <small>Até 10 ações por seleção · cálculo {new Date(r.dados.calculadoEm).toLocaleString("pt-BR")}</small>
        </>
      )}
    </>
  );
}
function Empresas() {
  const r = useCarregar(() => api.crm.comercial.empresas.query(), []);
  const [selecionada, setSelecionada] = useState("");
  const site = useSite();
  const ehGama = site.chave === "domus" || site.marca.nome.toLowerCase().includes("gama");
  const empresasLista = (r.dados ?? []).filter((e) => {
    if (ehGama) {
      const orig = (e.origem || "").toLowerCase();
      const nm = (e.nome || "").toLowerCase();
      if (orig.includes("otica") || orig.includes("construtora") || orig.includes("resolve")) return false;
      if (nm.includes("ótica") || nm.includes("otica") || nm.includes("construtora") || nm.includes("resolve"))
        return false;
    }
    return true;
  });
  const empresa = empresasLista.find((e) => e.id === selecionada) ?? empresasLista[0];
  return (
    <section className="plat-decisoes" aria-labelledby="acoes-grupo-titulo">
      <h2 id="acoes-grupo-titulo">Próximas ações do grupo</h2>
      <p>
        Prioridades com origem e critérios verificáveis. Cada decisão fica registrada; esta fila não envia mensagens.
      </p>
      {r.erro ? (
        <Erro mensagem={r.erro} tentar={r.recarregar} />
      ) : !r.dados ? (
        <Carregando texto="Consultando empresas disponíveis…" />
      ) : !empresa ? (
        <p>Nenhuma fonte comercial disponível para este perfil.</p>
      ) : (
        <>
          <label>
            Empresa{" "}
            <select value={empresa.id} onChange={(e) => setSelecionada(e.target.value)}>
              {empresasLista.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nome}
                </option>
              ))}
            </select>
          </label>
          {empresa.origem === "construtora" ? (
            <p>
              As oportunidades próprias da construtora estão na{" "}
              <Link to="/plataforma/negocios">Central de negócios</Link>, com qualificação, proposta e resultado.
            </p>
          ) : (
            <Fila key={empresa.id} empresaId={empresa.id} />
          )}
        </>
      )}
    </section>
  );
}
export function AcoesDoGrupo() {
  const ambiente = useAmbiente();
  return temPermissao(ambiente, "crm.comercial.ler") ? <Empresas /> : null;
}
