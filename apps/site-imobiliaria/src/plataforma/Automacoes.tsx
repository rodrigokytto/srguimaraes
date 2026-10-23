import { useCallback, useEffect, useState } from "react";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro, SITE } from "../lib/api";
import IndicadoresEconomicos from "./IndicadoresEconomicos";
import ResultadoEspecialista from "./ResultadoEspecialista";
import "./grupo.css";
import HarveyComercial from "./HarveyComercial";
import MicrosoftIA from "./MicrosoftIA";

type Resumo = Awaited<ReturnType<typeof api.automacao.resumo.query>>;
const nomesEtapas: Record<string, string> = {
  evidencias: "Consultar evidências agregadas autorizadas",
  sintese: "Analisar indicadores com o modelo do grupo",
  baseline: "Medir a situação inicial",
  projecao: "Atualizar dados do acervo",
  qualidade: "Conferir qualidade e origem",
  conexoes: "Verificar conexões",
  conferencia: "Conferir documentos",
  agentes: "Executar agentes da imobiliária",
};
const estados: Record<string, string> = {
  enfileirada: "Na fila",
  executando: "Executando",
  aguardando_aprovacao: "Aguardando aprovação",
  aguardando_tentativa: "Nova tentativa agendada",
  concluida: "Concluída",
  falhou: "Falhou",
  cancelada: "Cancelada",
  incerta: "Resultado incerto — conferir antes de repetir",
};
export default function Automacoes() {
  const ambiente = useAmbiente();
  const [dados, setDados] = useState<Resumo | null>(null),
    [erro, setErro] = useState(""),
    [ocupado, setOcupado] = useState(false),
    [aviso, setAviso] = useState("");
  const carregar = useCallback(async () => setDados(await api.automacao.resumo.query({ site: SITE })), []);
  useEffect(() => {
    carregar().catch((e) => setErro(mensagemErro(e)));
  }, [carregar]);
  async function acao(fn: () => Promise<unknown>) {
    setOcupado(true);
    setErro("");
    setAviso("");
    try {
      await fn();
      await carregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  async function processar() {
    for (let i = 0; i < 6; i++) {
      const r = await api.automacao.processar.mutate({ site: SITE });
      await carregar();
      if (!r || ["aguardando_aprovacao", "incerta", "falhou", "aguardando_tentativa"].includes(r.estado)) break;
    }
    setAviso("Rodada concluída. Confira os resultados e as pendências abaixo.");
  }
  return (
    <section className="grupo-pagina">
      <header className="grupo-topo">
        <div>
          <p className="grupo-eyebrow">Operação por agentes · execução verificável</p>
          <h1>Automações e execuções</h1>
          <p>Planos definidos, fontes identificadas, etapas retomáveis e histórico de cada decisão.</p>
        </div>
        <button type="button" className="plat-botao sec" disabled={ocupado} onClick={() => acao(carregar)}>
          Atualizar
        </button>
      </header>
      {temPermissao(ambiente, "integracoes.ler") && <IndicadoresEconomicos />}
      <HarveyComercial />
      {temPermissao(ambiente, "ia.ler") && temPermissao(ambiente, "integracoes.ler") && <MicrosoftIA />}
      {erro && (
        <p className="grupo-erro" role="alert">
          {erro}
        </p>
      )}
      {aviso && <p role="status">{aviso}</p>}
      {dados && (
        <>
          <p className="grupo-aviso">
            {dados.modo === "memoria"
              ? "Piloto temporário: fila e histórico são perdidos ao reiniciar. A execução agendada depende de banco persistente e agendador configurado."
              : "Fila e progresso das etapas gravados no banco. O agendamento depende da configuração do executor."}{" "}
            Estes planos usam regras e ferramentas dos módulos; isso não significa que novos modelos de IA ou canais
            externos estejam conectados.
          </p>
          <section className="grupo-cartao" aria-label="Estado do executor">
            <h2>Execução da fila</h2>
            <p>
              {ambiente?.agendamentoSolicitado && dados.modo === "postgres"
                ? "Servidor preparado para receber chamadas do agendador."
                : "Agendamento automático não habilitado neste ambiente."}{" "}
              A agenda externa e o próximo disparo não foram verificados por esta tela.
            </p>
            <p>
              Última atualização registrada:{" "}
              {dados.execucoes.length
                ? new Date(Math.max(...dados.execucoes.map((e) => Date.parse(e.atualizadaEm)))).toLocaleString("pt-BR")
                : "nenhuma execução registrada"}
              .
            </p>
            <p>
              {dados.execucoes.filter((e) => e.estado === "executando").length} em execução ·{" "}
              {dados.execucoes.filter((e) => e.estado === "aguardando_aprovacao").length} aguardando aprovação ·{" "}
              {dados.execucoes.filter((e) => e.estado === "aguardando_tentativa").length} aguardando nova tentativa.
            </p>
            {dados.execucoes
              .filter((e) => e.estado === "aguardando_tentativa")
              .map((e) => (
                <p key={e.id}>
                  Nova tentativa de {e.fluxoId} elegível a partir de {new Date(e.proximaEm).toLocaleString("pt-BR")}.
                  depende de uma chamada do executor.
                </p>
              ))}
          </section>
          <div className="grupo-acoes">
            <button
              type="button"
              className="plat-botao"
              disabled={ocupado || dados.pausada || !dados.podeExecutar}
              onClick={() => acao(processar)}
            >
              {ocupado ? "Processando…" : "Processar fila"}
            </button>
            <button
              type="button"
              className="plat-botao sec"
              disabled={ocupado || !dados.podeAdministrar}
              onClick={() => acao(() => api.automacao.pausar.mutate({ site: SITE, pausada: !dados.pausada }))}
            >
              {dados.pausada ? "Retomar execução" : "Pausar novas etapas"}
            </button>
            <span>{dados.pausada ? "Fila pausada. A etapa em andamento pode concluir." : "Fila disponível."}</span>
          </div>
          <div className="grupo-integracoes">
            {dados.fluxos.map((f) => (
              <article className="grupo-cartao" key={f.id}>
                <h2>{f.nome}</h2>
                <p>{f.descricao}</p>
                {f.pendencia && <p role="status">{f.pendencia}</p>}
                <ol>
                  {f.passos.map((p) => (
                    <li key={p.id}>
                      {nomesEtapas[p.id] ?? p.id} ·{" "}
                      {p.risco === "externa"
                        ? "exige aprovação"
                        : p.risco === "interna"
                          ? "atualização interna"
                          : "consulta"}
                    </li>
                  ))}
                </ol>
                <button
                  type="button"
                  className="plat-botao sec"
                  disabled={
                    ocupado ||
                    !!f.pendencia ||
                    dados.pausada ||
                    !dados.podeExecutar ||
                    f.passos.some((p) => !temPermissao(ambiente, p.permissao))
                  }
                  onClick={() =>
                    acao(async () => {
                      await api.automacao.enfileirar.mutate({ site: SITE, fluxo: f.id, chave: crypto.randomUUID() });
                      await processar();
                    })
                  }
                >
                  Iniciar plano
                </button>
              </article>
            ))}
          </div>
          <section className="grupo-cartao">
            <h2>Execuções recentes</h2>
            {!dados.execucoes.length && (
              <p>Nenhuma execução nesta empresa. Inicie um plano para registrar o primeiro ciclo.</p>
            )}
            <div className="grupo-documentos">
              {dados.execucoes.map((j) => (
                <article key={j.id}>
                  <div className="grupo-topo">
                    <h3>{dados.fluxos.find((f) => f.id === j.fluxoId)?.nome ?? j.fluxoId}</h3>
                    <span className={`grupo-status ${j.estado}`}>{estados[j.estado]}</span>
                  </div>
                  <p>
                    Etapas concluídas: {j.passo} · Tentativas na etapa: {j.tentativas} · Início:{" "}
                    {new Date(j.criadaEm).toLocaleString("pt-BR")}
                  </p>
                  {j.erro && <p>{j.erro}</p>}
                  {j.estado === "aguardando_tentativa" && (
                    <p>
                      Próxima tentativa após {new Date(j.proximaEm).toLocaleString("pt-BR")}. O resultado será conferido
                      na próxima rodada do executor.
                    </p>
                  )}
                  {j.estado === "aguardando_aprovacao" && (
                    <details>
                      <summary>Revisar ação pendente</summary>
                      <p>{dados.fluxos.find((f) => f.id === j.fluxoId)?.descricao}</p>
                      <p>
                        A aprovação vale somente para a etapa atual. Não habilita transmissão fiscal nem envio de
                        mensagens.
                      </p>
                      <button
                        type="button"
                        disabled={ocupado || !dados.podeAprovar}
                        className="plat-botao"
                        onClick={() =>
                          acao(async () => {
                            await api.automacao.aprovar.mutate({ site: SITE, id: j.id });
                            await processar();
                          })
                        }
                      >
                        Aprovar esta etapa e continuar
                      </button>
                    </details>
                  )}
                  {!["concluida", "falhou", "cancelada"].includes(j.estado) && (
                    <button
                      type="button"
                      className="grupo-link"
                      disabled={ocupado || !dados.podeExecutar}
                      onClick={() => acao(() => api.automacao.cancelar.mutate({ site: SITE, id: j.id }))}
                    >
                      Cancelar próximos passos
                    </button>
                  )}
                  <ResultadoEspecialista resultado={j.resultados.sintese} />
                  <details>
                    <summary>Detalhes dos resultados e fontes</summary>
                    <pre className="grupo-json">{JSON.stringify(j.resultados, null, 2)}</pre>
                  </details>
                  <details>
                    <summary>Histórico auditável</summary>
                    <ol>
                      {j.historico.map((h, i) => (
                        <li key={`${h.em}-${h.acao}-${h.passo}-${i.toString()}`}>
                          {new Date(h.em).toLocaleString("pt-BR")} · {h.acao} · etapa {h.passo + 1} · {h.ator}
                        </li>
                      ))}
                    </ol>
                  </details>
                </article>
              ))}
            </div>
          </section>
        </>
      )}
    </section>
  );
}
