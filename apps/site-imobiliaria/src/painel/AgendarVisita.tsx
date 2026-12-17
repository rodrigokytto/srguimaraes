import { type FormEvent, useEffect, useState } from "react";
import BuscaResponsavel from "../componentes/BuscaResponsavel";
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
  const [enviandoWhats, setEnviandoWhats] = useState(false);
  const [whatsFeedback, setWhatsFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  async function enviarConfirmacaoWhatsApp() {
    if (!agendamento) return;
    setEnviandoWhats(true);
    setWhatsFeedback(null);
    try {
      const dataInicio = new Date(agendamento.inicio).toLocaleDateString("pt-BR", { timeZone: "America/Cuiaba" });
      const horaInicio = new Date(agendamento.inicio).toLocaleTimeString("pt-BR", {
        timeZone: "America/Cuiaba",
        hour: "2-digit",
        minute: "2-digit",
      });
      const res = await fetch("/api/gestao-portal/atendimento/waha/acao", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-portal-request": "1" },
        body: JSON.stringify({
          acao: "confirmar-agendamento-visita",
          agendamento: {
            clienteNome: pedido.nome,
            clienteTelefone: pedido.telefone,
            imovelTitulo: pedido.imovelCodigo
              ? `Imóvel Cód. ${pedido.imovelCodigo}`
              : "Imóvel Selecionado Guimarães Construtora",
            endereco: "Tangará da Serra - MT",
            data: dataInicio,
            horario: horaInicio,
            corretorNome: "Equipe Guimarães Construtora (CRECI J 6949)",
            protocolo: pedido.protocolo,
          },
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setWhatsFeedback({
          ok: true,
          msg: `Confirmação de agendamento entregue com sucesso no WhatsApp (+55 65 99660-4681) para ${pedido.nome}!`,
        });
      } else {
        setWhatsFeedback({ ok: false, msg: data.erro || "Falha ao enviar mensagem de confirmação." });
      }
    } catch (e: any) {
      setWhatsFeedback({ ok: false, msg: e?.message || "Erro de conexão ao enviar WhatsApp." });
    } finally {
      setEnviandoWhats(false);
    }
  }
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
        <div style={{ display: "flex", flexDirection: "column", gap: "8px", margin: "8px 0" }}>
          <p style={{ margin: 0 }}>
            Reservada pela equipe:{" "}
            {new Date(agendamento.inicio).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })} até{" "}
            {new Date(agendamento.fim).toLocaleTimeString("pt-BR", {
              timeZone: "America/Cuiaba",
              hour: "2-digit",
              minute: "2-digit",
            })}{" "}
            (Cuiabá).
          </p>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <button
              type="button"
              className="botao botao-pequeno"
              style={{
                background: "#059669",
                color: "#ffffff",
                borderColor: "#059669",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontWeight: 700,
              }}
              onClick={enviarConfirmacaoWhatsApp}
              disabled={enviandoWhats}
            >
              {enviandoWhats ? "Enviando no WhatsApp..." : "📲 Enviar Confirmação de Visita no WhatsApp"}
            </button>
          </div>
          {whatsFeedback && (
            <p
              style={{
                fontSize: "12px",
                fontWeight: 600,
                color: whatsFeedback.ok ? "#059669" : "#e11d48",
                margin: 0,
              }}
            >
              {whatsFeedback.msg}
            </p>
          )}
        </div>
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
                <BuscaResponsavel
                  nome="responsavel"
                  rotulo="Responsável"
                  equipe={equipe}
                  obrigatorio
                  padrao={podeEquipe ? (responsavel ?? "") : (usuarioId ?? "")}
                />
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
