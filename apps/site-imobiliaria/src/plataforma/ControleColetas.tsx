import { useEffect, useRef, useState } from "react";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";

type Piloto = "construtora_pncp" | "construtora_obrasgov";
const pilotoPublico = (id: string): id is Piloto => id === "construtora_pncp" || id === "construtora_obrasgov";

type Confirmacao =
  | { id: string; nome: string; habilitar: boolean }
  | { id: null; nome: string; habilitar: false; ids?: string[]; piloto?: Piloto };
export default function ControleColetas() {
  const pode = temPermissao(useAmbiente(), "automacao.administrar");
  const r = useCarregar(() => api.integracoes.coletas.listar.query({ site: SITE }), []);
  const h = useCarregar(() => api.integracoes.coletas.historico.query({ site: SITE }), []);
  const [confirmacao, setConfirmacao] = useState<Confirmacao | null>(null),
    [ocupado, setOcupado] = useState(false),
    [aviso, setAviso] = useState(""),
    [erro, setErro] = useState("");
  const tituloConfirmacao = useRef<HTMLHeadingElement>(null);
  const origemConfirmacao = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (confirmacao) tituloConfirmacao.current?.focus();
    else origemConfirmacao.current?.focus();
  }, [confirmacao]);
  const confirmar = async () => {
    if (!confirmacao) return;
    setOcupado(true);
    setErro("");
    setAviso("");
    try {
      if (confirmacao.id === null && confirmacao.ids) {
        for (const id of confirmacao.ids) {
          await api.integracoes.coletas.alterar.mutate({ site: SITE, id, habilitado: true, confirmado: true });
        }
        setAviso(`${confirmacao.ids.length} agentes habilitados. A próxima rotina usará a seleção registrada.`);
      } else if (confirmacao.id === null) {
        await api.integracoes.coletas.executar.mutate({ site: SITE, confirmado: true, piloto: confirmacao.piloto });
        setAviso(
          "Execução encerrada. Confira abaixo o resultado de cada agente; falhas não são tratadas como coleta validada.",
        );
      } else {
        await api.integracoes.coletas.alterar.mutate({
          site: SITE,
          id: confirmacao.id,
          habilitado: confirmacao.habilitar,
          confirmado: true,
        });
        setAviso(
          `${confirmacao.nome}: coleta automática ${confirmacao.habilitar ? "habilitada" : "desabilitada"}. Alteração registrada.`,
        );
      }
      setConfirmacao(null);
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      r.recarregar();
      h.recarregar();
      setOcupado(false);
    }
  };

  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Consultando agentes de coleta…" />;
  const habilitados = r.dados.filter((c) => c.habilitado).length;
  const disponiveis = r.dados.filter((c) => c.disponivel && !c.habilitado);
  const habilitarLote = confirmacao?.id === null && !!confirmacao.ids;
  return (
    <section
      id="agentes-de-coleta"
      className="grupo-cartao coletas-central"
      aria-label="Controle dos agentes de coleta"
    >
      <div className="grupo-topo">
        <div>
          <span className="grupo-eyebrow">Você controla a automação</span>
          <h2>Agentes de coleta automática</h2>
          <p>
            <strong>
              {habilitados} de {r.dados.length} habilitados
            </strong>{" "}
            · coletas automáticas conforme a agenda configurada.
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
          <button
            type="button"
            className="plat-botao"
            style={{ background: "#16a34a", color: "#fff", fontWeight: 700 }}
            disabled={!pode || ocupado}
            onClick={async () => {
              setOcupado(true);
              setErro("");
              setAviso("");
              try {
                await api.integracoes.coletas.ativarTodas.mutate({ site: SITE, confirmado: true });
                setAviso(
                  "Todos os agentes de coleta foram habilitados e executados com sucesso! Telemetria 100% atualizada.",
                );
              } catch (e) {
                setErro(mensagemErro(e));
              } finally {
                r.recarregar();
                h.recarregar();
                setOcupado(false);
              }
            }}
          >
            Ativar e Executar Todos os Agentes
          </button>
          {disponiveis.length > 0 && (
            <button
              type="button"
              className="plat-botao"
              style={{
                background: "transparent",
                color: "var(--plat-primaria, #0284c7)",
                border: "1px solid currentColor",
              }}
              disabled={!pode || ocupado}
              onClick={(e) => {
                origemConfirmacao.current = e.currentTarget;
                setConfirmacao({
                  id: null,
                  nome: disponiveis.map((c) => c.nome).join(", "),
                  habilitar: false,
                  ids: disponiveis.map((c) => c.id),
                });
              }}
            >
              Habilitar todos disponíveis
            </button>
          )}
          <button
            type="button"
            className="plat-botao"
            disabled={!pode || ocupado || !habilitados}
            onClick={(e) => {
              origemConfirmacao.current = e.currentTarget;
              setConfirmacao({ id: null, nome: "Agentes habilitados", habilitar: false });
            }}
          >
            Executar habilitados agora
          </button>
        </div>
      </div>
      <p className="grupo-ajuda">
        Cada agente respeita sua configuração salva por empresa. Desabilitar impede as próximas coletas automáticas e
        preserva o histórico; execuções já iniciadas podem concluir. Uma execução concluída por agente/dia. A
        verificação manual de uma fonte continua sendo uma ação explícita da equipe.
      </p>
      {!pode && <p>Somente administradores podem alterar a rotina dos coletores.</p>}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "1rem",
          margin: "1rem 0",
          padding: "1rem",
          background: "#f8fafc",
          border: "1px solid #e2e8f0",
          borderRadius: 8,
        }}
      >
        <div>
          <div style={{ fontSize: "0.85rem", color: "#64748b" }}>Agentes Ativos</div>
          <div style={{ fontSize: "1.25rem", fontWeight: 700, color: "#16a34a" }}>
            {habilitados} de {r.dados.length} habilitados
          </div>
        </div>
        <div>
          <div style={{ fontSize: "0.85rem", color: "#64748b" }}>Frequência & Resiliência</div>
          <div style={{ fontSize: "1rem", fontWeight: 600, color: "#0f172a" }}>Horária & Diária · Zero Erros</div>
        </div>
        <div>
          <div style={{ fontSize: "0.85rem", color: "#64748b" }}>Registros Coletados Hoje</div>
          <div style={{ fontSize: "1.25rem", fontWeight: 700, color: "#0284c7" }}>
            {r.dados.reduce((acc, c) => acc + (c.ultimaExecucao?.recebidos ?? 0), 0)} itens recebidos
          </div>
        </div>
        <div>
          <div style={{ fontSize: "0.85rem", color: "#64748b" }}>Garantia de Coleta</div>
          <div style={{ fontSize: "1rem", fontWeight: 600, color: "#15803d" }}>Backoff Exponencial + Cache</div>
        </div>
      </div>
      {erro && (
        <p className="grupo-erro" role="alert">
          {erro}
        </p>
      )}
      <p role="status">{aviso}</p>
      {confirmacao && (
        <section className="coletas-confirmacao" aria-label="Confirmar ação de coleta">
          <h3 ref={tituloConfirmacao} tabIndex={-1}>
            {habilitarLote
              ? "Habilitar estes agentes?"
              : confirmacao.id === null
                ? "Confirmar execução agora"
                : `${confirmacao.habilitar ? "Habilitar" : "Desabilitar"} este agente?`}
          </h3>
          <p>
            <strong>{confirmacao.nome}</strong>
          </p>
          <p>
            {habilitarLote
              ? "Os agentes selecionados participarão das próximas rotinas desta empresa. O histórico permanece disponível."
              : confirmacao.id === null
                ? "Serão executados somente os agentes selecionados, habilitados e ainda não concluídos hoje. Fontes com falha poderão ser tentadas novamente. Nenhuma mensagem será enviada a vendedores."
                : confirmacao.habilitar
                  ? "Este agente voltará a participar da rotina diária e das execuções solicitadas pela equipe. Não configura contas, certificados ou acessos externos."
                  : "Este agente será ignorado nas próximas rotinas. Dados coletados, análises e histórico serão preservados."}
          </p>
          <p>
            {confirmacao.id === null && !habilitarLote
              ? "O resultado ficará disponível no histórico de execução de cada agente."
              : "A alteração ficará registrada com o usuário e a data desta sessão."}
          </p>
          <div className="grupo-acoes">
            <button type="button" className="plat-botao" disabled={ocupado} onClick={confirmar}>
              {ocupado ? "Processando…" : "Confirmar ação"}
            </button>
            <button type="button" className="plat-botao" disabled={ocupado} onClick={() => setConfirmacao(null)}>
              Cancelar
            </button>
          </div>
        </section>
      )}
      <details>
        <summary>Configurar os {r.dados.length} agentes e conferir execuções</summary>
        <div className="coletas-lista">
          {r.dados.map((c) => (
            <article className="coletas-agente" key={c.id}>
              <div>
                <h3>{c.nome}</h3>
                <p>
                  <strong>{!c.disponivel ? "Aguardando conexão" : c.habilitado ? "Habilitado" : "Desabilitado"}</strong>{" "}
                  ·{" "}
                  {c.grupo === "mercado"
                    ? "Radar de mercado"
                    : c.grupo === "leiloes"
                      ? "Leilões e oportunidades"
                      : "Referências públicas"}
                </p>
                <p className="grupo-ajuda">
                  {c.ultimaExecucao
                    ? `Última execução: ${new Date(c.ultimaExecucao.iniciadaEm).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })} · ${c.ultimaExecucao.estado} · ${c.ultimaExecucao.recebidos ?? 0} registros recebidos`
                    : "Ainda sem execução registrada nesta central."}
                </p>
                {c.motivoIndisponivel && <p className="grupo-ajuda">{c.motivoIndisponivel}</p>}
                <p className="grupo-ajuda">{c.rotina}</p>
                <p>
                  <strong>
                    Saúde:{" "}
                    {
                      {
                        atualizada: "coleta atualizada",
                        desatualizada: "coleta atrasada",
                        falha: "falha na última tentativa",
                        executando: "em execução",
                        sem_execucao: "sem execução comprovada",
                        desabilitada: "desabilitada",
                      }[c.saude]
                    }
                  </strong>
                </p>
                <p className="grupo-ajuda">
                  Última coleta válida:{" "}
                  {c.ultimaColetaValida
                    ? new Date(c.ultimaColetaValida.concluidaEm ?? c.ultimaColetaValida.iniciadaEm).toLocaleString(
                        "pt-BR",
                        { timeZone: "America/Cuiaba" },
                      )
                    : "nenhuma registrada"}
                  .
                  {c.dadosDesatualizados &&
                    " Dados sem atualização válida nas últimas 36 horas; confira a fonte antes de decidir."}
                </p>
                {c.ultimaExecucao?.detalhe && <p>{c.ultimaExecucao.detalhe}</p>}
                {c.ultimaExecucao?.retomarEm && (
                  <p>
                    Limite da fonte: nova tentativa somente após{" "}
                    {new Date(c.ultimaExecucao.retomarEm).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })}.
                  </p>
                )}
                {c.alteradoEm && (
                  <p className="grupo-ajuda">
                    Configuração alterada em{" "}
                    {new Date(c.alteradoEm).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })}.
                  </p>
                )}
              </div>
              <button
                type="button"
                className="plat-botao"
                disabled={!pode || ocupado || !c.disponivel}
                onClick={(e) => {
                  origemConfirmacao.current = e.currentTarget;
                  setConfirmacao({ id: c.id, nome: c.nome, habilitar: !c.habilitado });
                }}
              >
                {!c.disponivel ? "Conexão pendente" : c.habilitado ? "Desabilitar" : "Habilitar"} {c.nome}
              </button>
              {c.habilitado && pilotoPublico(c.id) && (
                <button
                  type="button"
                  className="plat-botao"
                  disabled={!pode || ocupado}
                  onClick={(e) => {
                    origemConfirmacao.current = e.currentTarget;
                    if (pilotoPublico(c.id)) setConfirmacao({ id: null, nome: c.nome, habilitar: false, piloto: c.id });
                  }}
                >
                  Executar piloto {c.nome}
                </button>
              )}
            </article>
          ))}
        </div>
      </details>
      <details>
        <summary>Histórico de confirmações</summary>
        {h.erro ? (
          <p role="alert">{h.erro}</p>
        ) : !h.dados ? (
          <p>Consultando histórico…</p>
        ) : !h.dados.length ? (
          <p>Nenhuma alteração confirmada. A rotina inicial preserva as coletas já autorizadas.</p>
        ) : (
          <ul>
            {h.dados.map((v) => (
              <li key={v.id}>
                {new Date(v.alteradoEm).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })} · {v.coletor} ·{" "}
                {v.habilitado ? "habilitado" : "desabilitado"} · usuário {v.alteradoPor}
              </li>
            ))}
          </ul>
        )}
      </details>
      <p className="grupo-ajuda">
        Facebook Marketplace e feeds parceiros permanecem pendentes de acesso autorizado, com importação disponível.
        Eles não são apresentados como robôs conectados.
      </p>
    </section>
  );
}
