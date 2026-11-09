import { type FormEvent, useEffect, useState } from "react";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, lerTokenPainel, mensagemErro, type Pedido, SITE } from "../lib/api";

export function AgendarVisita({ pedido, aoMudar }: { pedido: Pedido; aoMudar: () => void }) {
  const ambiente = useAmbiente();
  const podeEquipe = temPermissao(ambiente, "acesso.gerenciar");
  const usuarioId = ambiente?.usuarioId;
  const responsavel = pedido.visita?.agendamento?.responsavelId ?? pedido.responsavelId;
  const podeAgendar =
    temPermissao(ambiente, "imobiliaria.lead.gravar") &&
    (podeEquipe || (!!usuarioId && (!responsavel || responsavel === usuarioId)));
  const [aberto, setAberto] = useState(false);
  const [equipe, setEquipe] = useState<{ id: string; nome: string }[]>([]);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [salvando, setSalvando] = useState(false);
  useEffect(() => {
    if (!aberto) return;
    let vivo = true;
    fetch("/painel/equipe", { headers: { authorization: `Bearer ${lerTokenPainel() ?? ""}` } })
      .then(async (r) => {
        if (!r.ok) throw Error("Não foi possível carregar a equipe. Tente novamente.");
        return r.json();
      })
      .then((dados) => {
        if (vivo) setEquipe(podeEquipe ? dados : dados.filter((p: { id: string }) => p.id === usuarioId));
      })
      .catch((e) => {
        if (vivo) setErro(mensagemErro(e));
      });
    return () => {
      vivo = false;
    };
  }, [aberto, podeEquipe, usuarioId]);
  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (salvando) return;
    const dados = new FormData(e.currentTarget);
    setSalvando(true);
    setErro("");
    setAviso("");
    try {
      await api.imobiliaria.admin.pedidos.agendarVisita.mutate({
        site: SITE,
        id: pedido.id,
        inicio: new Date(String(dados.get("inicio"))).toISOString(),
        fim: new Date(String(dados.get("fim"))).toISOString(),
        responsavelId: String(dados.get("responsavel")),
      });
      setAberto(false);
      setAviso("Horário reservado pela equipe. Confirme com o cliente; nenhum convite externo foi enviado.");
      aoMudar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setSalvando(false);
    }
  }
  const agendamento = pedido.visita?.agendamento;
  return (
    <section aria-labelledby={`visita-${pedido.id}`}>
      <h3 id={`visita-${pedido.id}`}>Visita com horário</h3>
      {agendamento && (
        <p>
          Reservada pela equipe: {new Date(agendamento.inicio).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })}{" "}
          até{" "}
          {new Date(agendamento.fim).toLocaleTimeString("pt-BR", {
            timeZone: "America/Cuiaba",
            hour: "2-digit",
            minute: "2-digit",
          })}{" "}
          (Cuiabá).
        </p>
      )}
      {podeAgendar && !["ganho", "perdido"].includes(pedido.status) && (
        <>
          <button
            type="button"
            className="botao botao-contorno botao-pequeno"
            aria-expanded={aberto}
            onClick={() => setAberto(!aberto)}
          >
            {aberto ? "Fechar agendamento" : agendamento ? "Reagendar visita" : "Reservar horário"}
          </button>
          {aberto && (
            <form onSubmit={salvar}>
              <fieldset disabled={salvando}>
                <legend>Horários no fuso do dispositivo: {Intl.DateTimeFormat().resolvedOptions().timeZone}</legend>
                <label>
                  Início <input name="inicio" type="datetime-local" required />
                </label>
                <label>
                  Fim <input name="fim" type="datetime-local" required />
                </label>
                <label>
                  Responsável{" "}
                  <select
                    name="responsavel"
                    required
                    defaultValue={podeEquipe ? (responsavel ?? "") : (usuarioId ?? "")}
                  >
                    <option value="">Escolha uma pessoa</option>
                    {equipe.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nome}
                      </option>
                    ))}
                  </select>
                </label>
                <p>O sistema verifica conflitos da equipe. A confirmação do cliente deve ser feita no atendimento.</p>
                <button type="submit" className="botao botao-pequeno" disabled={!equipe.length}>
                  {salvando ? "Reservando…" : "Reservar horário"}
                </button>
              </fieldset>
            </form>
          )}
        </>
      )}
      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
      {aviso && <p role="status">{aviso}</p>}
    </section>
  );
}
