import { useState } from "react";
import { api, mensagemErro } from "../lib/api";

type Painel = Awaited<ReturnType<typeof api.crm.fichas.painel.query>>;
export default function AssistenteCliente360({ painel: p, atualizar }: { painel: Painel; atualizar: () => void }) {
  const [ocupado, setOcupado] = useState(false),
    [erro, setErro] = useState(""),
    [aviso, setAviso] = useState("");
  const base = { empresaId: p.empresa.id, pessoaId: p.pessoaId };
  async function executar(acao: () => Promise<string>) {
    if (ocupado) return;
    setOcupado(true);
    setErro("");
    setAviso("");
    try {
      setAviso(await acao());
      atualizar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  const pendentes = p.assistente.tarefas.filter((t) => t.estado === "pendente"),
    concluidas = p.assistente.tarefas.filter((t) => t.estado === "concluida");
  return (
    <section className="grupo-cartao c360-assistente" aria-label="Assistente do atendimento">
      <p className="grupo-ajuda">PRÓXIMO PASSO DO CLIENTE</p>
      <h3>O que fazer agora?</h3>
      <p>
        {pendentes.length
          ? `${pendentes.length} tarefas internas pendentes.`
          : "Organize as fichas para conferir pendências e preparar o atendimento."}
      </p>
      <p>
        {p.assistente.iaDisponivel
          ? "O Cérebro pode ordenar prioridades com o modelo e o orçamento da empresa. Identidade, contatos e texto privado não entram nessa ordenação."
          : "Organização por critérios estruturados. IA indisponível para este perfil ou instalação; não é apresentada como ativa."}
      </p>
      {p.podeGravar && (
        <button
          className="plat-botao"
          type="button"
          disabled={ocupado || !p.fichas.length}
          onClick={() =>
            void executar(async () => {
              const r = await api.crm.fichas.organizar.mutate(base);
              const comIA = r.resultados.some((x) => x.origem === "ia");
              return `${comIA ? "Prioridades organizadas com IA." : "Atendimento organizado por critérios estruturados."} ${r.parcial ? "Há mais de 20 fichas; esta rodada é parcial." : "Tarefas internas atualizadas, sem duplicação."}`;
            })
          }
        >
          {ocupado ? "Organizando…" : "Organizar atendimento"}
        </button>
      )}
      {!p.fichas.length && <p>Comece em “Nova demanda ou captação” e registre o que este cliente precisa.</p>}
      <p role="status">{aviso}</p>
      {erro && <p role="alert">{erro}</p>}
      {p.assistente.execucoes.some((e) => e.estado === "aguarda_retentativa") && (
        <p role="note">
          Uma organização automática ficou pendente. Use “Organizar atendimento” para tentar novamente; a ficha salva
          foi preservada.
        </p>
      )}
      <ol className="c360-assistente-tarefas">
        {pendentes.map((t) => (
          <li key={t.id}>
            <strong>{t.titulo}</strong>
            <p>
              Demanda: {t.objetivo} · Prazo: {new Date(t.prazo).toLocaleString("pt-BR")}
            </p>
            <p>
              {t.motivo} · {t.origem === "ia" ? "Prioridade por IA" : "Critérios estruturados"} · Responsável:{" "}
              {p.responsaveis.find((r) => r.id === t.responsavelId)?.nome ?? "Conferir responsável"}
            </p>
            {p.podeGravar && (
              <button
                type="button"
                className="plat-botao sec"
                disabled={ocupado}
                onClick={() =>
                  void executar(async () => {
                    await api.crm.fichas.concluirTarefa.mutate({ ...base, id: t.id });
                    return "Tarefa interna concluída. Isso não registra contato ou envio.";
                  })
                }
              >
                Concluir tarefa: {t.titulo}
              </button>
            )}
          </li>
        ))}
      </ol>
      {!!concluidas.length && (
        <details>
          <summary>Tarefas concluídas ({concluidas.length})</summary>
          <ul>
            {concluidas.map((t) => (
              <li key={t.id}>
                {t.titulo} · Concluída em{" "}
                {t.concluidoEm ? new Date(t.concluidoEm).toLocaleString("pt-BR") : "data a conferir"}
              </li>
            ))}
          </ul>
        </details>
      )}
      <details>
        <summary>Rotina automática desta empresa · {p.assistente.habilitado ? "ativada" : "desativada"}</summary>
        <p>
          Ao salvar uma ficha, a rotina cria ou atualiza tarefas internas com o responsável já definido. Novas versões
          superam pendências antigas. Não muda o cadastro, o funil ou o responsável; não envia mensagens, não registra
          conversa realizada e não aprova crédito.
        </p>
        {p.assistente.podeConfigurar && (
          <button
            type="button"
            className="plat-botao sec"
            disabled={ocupado}
            onClick={() =>
              void executar(async () => {
                await api.crm.fichas.configurarAssistente.mutate({ ...base, habilitado: !p.assistente.habilitado });
                return p.assistente.habilitado
                  ? "Rotina desativada para as próximas fichas salvas desta empresa."
                  : "Rotina ativada para as próximas fichas salvas desta empresa.";
              })
            }
          >
            {p.assistente.habilitado ? "Desativar rotina interna" : "Ativar rotina interna ao salvar fichas"}
          </button>
        )}
      </details>
    </section>
  );
}
