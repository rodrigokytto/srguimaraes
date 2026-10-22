import { useState } from "react";
import { api, mensagemErro, type Pedido, SITE } from "../lib/api";

function dataLocal(data: Date | string) {
  const d = new Date(data);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}
export function ProximaAcao({ pedido, aoMudar }: { pedido: Pedido; aoMudar: () => void }) {
  const [descricao, setDescricao] = useState(pedido.proximaAcao?.descricao ?? "");
  const [prazo, setPrazo] = useState(pedido.proximaAcao ? dataLocal(pedido.proximaAcao.prazo) : "");
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState("");
  const [erro, setErro] = useState("");
  const executar = async (concluir: boolean) => {
    if (!concluir && (!prazo || !Number.isFinite(new Date(prazo).getTime()))) {
      setErro("Informe uma data e horário válidos para a próxima ação.");
      return;
    }
    setSalvando(true);
    setErro("");
    setAviso("");
    try {
      if (concluir && pedido.proximaAcao)
        await api.imobiliaria.admin.pedidos.concluirAcao.mutate({
          site: SITE,
          id: pedido.id,
          acaoId: pedido.proximaAcao.id,
        });
      else
        await api.imobiliaria.admin.pedidos.agendarAcao.mutate({
          site: SITE,
          id: pedido.id,
          descricao,
          prazo: new Date(prazo).toISOString(),
        });
      setAviso(concluir ? "Conclusão registrada pela equipe. Nenhuma mensagem foi enviada." : "Próxima ação agendada.");
      aoMudar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setSalvando(false);
    }
  };
  const encerrado = ["ganho", "perdido"].includes(pedido.status);
  return (
    <section aria-labelledby={`acao-${pedido.id}`}>
      <h3 id={`acao-${pedido.id}`}>Próxima ação do atendimento</h3>
      {pedido.proximaAcao && (
        <p>
          {pedido.proximaAcao.descricao} · prazo{" "}
          {new Date(pedido.proximaAcao.prazo).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })} (Cuiabá)
          {pedido.proximaAcao.concluidaEm
            ? ` · concluída em ${new Date(pedido.proximaAcao.concluidaEm).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })}`
            : " · pendente"}
        </p>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void executar(false);
        }}
      >
        <fieldset disabled={salvando || encerrado} style={{ border: 0, padding: 0, margin: 0 }}>
          <div className="linha-acao">
            <label htmlFor={`acao-desc-${pedido.id}`}>O que fazer</label>
            <input
              id={`acao-desc-${pedido.id}`}
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              minLength={3}
              maxLength={200}
              required
              placeholder="Ex.: confirmar disponibilidade para visita"
            />
          </div>
          <div className="linha-acao">
            <label htmlFor={`acao-prazo-${pedido.id}`}>
              Prazo ({Intl.DateTimeFormat().resolvedOptions().timeZone})
            </label>
            <input
              type="datetime-local"
              id={`acao-prazo-${pedido.id}`}
              required
              value={prazo}
              onChange={(e) => setPrazo(e.target.value)}
            />
            <button type="submit" className="botao botao-contorno botao-pequeno">
              {salvando ? "Salvando…" : "Agendar próxima ação"}
            </button>
          </div>
        </fieldset>
      </form>
      {pedido.proximaAcao && !pedido.proximaAcao.concluidaEm && (
        <button
          type="button"
          disabled={salvando}
          className="botao botao-contorno botao-pequeno"
          onClick={() => void executar(true)}
        >
          Registrar conclusão da ação
        </button>
      )}
      {encerrado && (
        <p className="nota">
          Pedido encerrado. O registro da ação é preservado; novos agendamentos exigem reabrir o atendimento.
        </p>
      )}
      {aviso && <p role="status">{aviso}</p>}
      {erro && (
        <p role="alert" className="erro">
          {erro}
        </p>
      )}
    </section>
  );
}
