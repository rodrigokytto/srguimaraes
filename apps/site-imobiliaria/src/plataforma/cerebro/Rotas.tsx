import { History, Pencil } from "lucide-react";
import { useState } from "react";
import { api } from "../../lib/api";
import { useCarregar } from "../../lib/marca";
import { Carregando, Erro } from "../comum";
import {
  type Alvo,
  alvoTexto,
  dataHora,
  EscolherAlvo,
  modelosConhecidos,
  nomeTarefa,
  type Provedor,
  quem,
  type Rota,
  Selo,
  useAcao,
  Vazio,
} from "./base";

function EditarRota({
  rota,
  provedores,
  sugestoes,
  aoSalvar,
}: {
  rota: Rota;
  provedores: Provedor[];
  sugestoes: string[];
  aoSalvar: () => void;
}) {
  const [principal, setPrincipal] = useState<Alvo | null>(rota.principal);
  const [reserva, setReserva] = useState<Alvo | null>(rota.reserva ?? null);
  const [aprovacao, setAprovacao] = useState(rota.exigeAprovacao);
  const [moderada, setModerada] = useState(rota.moderada === true);
  const [motivo, setMotivo] = useState("");
  const a = useAcao();
  return (
    <form
      className="grupo-form cer-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!principal?.modeloId) return;
        void a
          .executar(
            () =>
              api.ia.rotasTenant.alterar.mutate({
                tarefa: rota.tarefa,
                principal,
                reserva: reserva?.modeloId ? reserva : null,
                exigeAprovacao: aprovacao,
                moderada,
                motivo,
              }),
            "Rota alterada. O histórico guarda o antes e o depois.",
          )
          .then((r) => r && aoSalvar());
      }}
    >
      <EscolherAlvo
        rotulo="Modelo principal"
        provedores={provedores}
        sugestoes={sugestoes}
        valor={principal}
        aoMudar={setPrincipal}
      />
      <EscolherAlvo
        rotulo="Reserva"
        provedores={provedores}
        sugestoes={sugestoes}
        valor={reserva}
        aoMudar={setReserva}
        opcional
      />
      <label className="cer-check">
        <input type="checkbox" checked={aprovacao} onChange={(e) => setAprovacao(e.target.checked)} /> Resultado só vale
        com aprovação humana
      </label>
      <label className="cer-check">
        <input
          type="checkbox"
          checked={moderada}
          disabled={moderada && rota.moderada === true}
          onChange={(e) => setModerada(e.target.checked)}
        />{" "}
        Moderada (entrada e resposta passam pela guarda)
      </label>
      <label className="inteiro">
        Motivo da alteração (fica no histórico)
        <input value={motivo} onChange={(e) => setMotivo(e.target.value)} minLength={5} maxLength={500} required />
      </label>
      <div className="grupo-acoes inteiro">
        <button
          type="submit"
          className="plat-botao"
          disabled={a.ocupado || !principal?.modeloId || motivo.trim().length < 5}
        >
          Salvar rota
        </button>
      </div>
      <div className="inteiro">{a.avisos}</div>
    </form>
  );
}

export function Rotas() {
  const r = useCarregar(async () => {
    const [rotas, provedores, historico, painel] = await Promise.all([
      api.ia.rotas.query(),
      api.ia.provedores.query(),
      api.ia.rotasTenant.historico.query({}),
      api.ia.painel.query({ dias: 1 }),
    ]);
    return { rotas, provedores, historico, reserva24h: painel.reserva24h };
  }, []);
  const [editando, setEditando] = useState<string | null>(null);
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Carregando rotas…" />;
  const { rotas, provedores, historico, reserva24h } = r.dados;
  if (rotas.length === 0)
    return (
      <Vazio titulo="Nenhuma rota de IA">
        As rotas nascem das variáveis de ambiente dos provedores. Ligue o modelo próprio ou o Vertex AI para que as
        cinco tarefas (atendimento, copiloto, documentos, anúncios e crédito) apareçam aqui.
      </Vazio>
    );
  const sugestoes = modelosConhecidos(rotas);
  return (
    <div className="otica-grade">
      <section className="grupo-cartao" aria-labelledby="cer-rotas">
        <h2 id="cer-rotas">Rotas por tarefa</h2>
        <p className="grupo-ajuda">
          Alterar aqui vale só para este grupo e não muda o ambiente. Trocar de modelo é alterar a rota: o histórico
          guarda quem, quando, o motivo e o antes e depois.
        </p>
        <div className="otica-tabela-rolagem">
          <table className="otica-tabela">
            <thead>
              <tr>
                <th scope="col">Tarefa</th>
                <th scope="col">Principal</th>
                <th scope="col">Reserva</th>
                <th scope="col">Regras</th>
                <th scope="col">Instrução ativa</th>
                <th scope="col">
                  <span className="so-leitor">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rotas.map((rota) => (
                <tr key={rota.tarefa}>
                  <th scope="row">
                    {nomeTarefa(rota.tarefa)}
                    <div className="grupo-ajuda mono">{rota.tarefa}</div>
                  </th>
                  <td className="mono">{alvoTexto(rota.principal)}</td>
                  <td className="mono">{alvoTexto(rota.reserva)}</td>
                  <td>
                    {rota.moderada && <Selo tipo="ok">moderada</Selo>}{" "}
                    {rota.exigeAprovacao && <Selo tipo="aviso">aprovação humana</Selo>}{" "}
                    {rota.alterada && <Selo>alterada por {quem(rota.alteradaPor)}</Selo>}
                  </td>
                  <td>{rota.versaoInstrucao ? `versão ${rota.versaoInstrucao.numero}` : "padrão do ambiente"}</td>
                  <td>
                    <button
                      type="button"
                      className="plat-botao sec peq"
                      aria-expanded={editando === rota.tarefa}
                      onClick={() => setEditando(editando === rota.tarefa ? null : rota.tarefa)}
                    >
                      <Pencil aria-hidden="true" /> {editando === rota.tarefa ? "Fechar" : "Alterar"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {editando && (
          <EditarRota
            key={editando}
            rota={rotas.find((x) => x.tarefa === editando)!}
            provedores={provedores}
            sugestoes={sugestoes}
            aoSalvar={() => {
              setEditando(null);
              r.recarregar();
            }}
          />
        )}
      </section>

      <section className="grupo-cartao" aria-labelledby="cer-reserva">
        <h2 id="cer-reserva">Reserva acionada nas últimas 24 h</h2>
        {reserva24h.length === 0 ? (
          <p className="grupo-ajuda">Nenhuma resposta precisou da reserva.</p>
        ) : (
          <ul className="cer-lista">
            {reserva24h.map((x) => (
              <li key={`${x.em}-${x.tarefa}`}>
                <strong>{dataHora(x.em)}</strong> · {nomeTarefa(x.tarefa)} respondeu por{" "}
                <span className="mono">{x.modelo}</span>
                {x.motivo && <div className="grupo-ajuda">Motivo: {x.motivo}</div>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="grupo-cartao" aria-labelledby="cer-historico">
        <h2 id="cer-historico">
          <History aria-hidden="true" size={18} /> Histórico de alterações
        </h2>
        {historico.length === 0 ? (
          <p className="grupo-ajuda">Nenhuma alteração ainda: todas as rotas seguem o ambiente.</p>
        ) : (
          <ol className="cer-lista">
            {historico.map((h) => (
              <li key={h.id}>
                <strong>{dataHora(h.em)}</strong> · {quem(h.por)} · {nomeTarefa(h.tarefa)}
                <div>Motivo: {h.motivo}</div>
                <div className="grupo-ajuda mono">
                  {alvoTexto(h.antes.principal)} (reserva {alvoTexto(h.antes.reserva)}) →{" "}
                  {alvoTexto(h.depois.principal)} (reserva {alvoTexto(h.depois.reserva)})
                  {h.antes.exigeAprovacao !== h.depois.exigeAprovacao &&
                    ` · aprovação: ${h.depois.exigeAprovacao ? "sim" : "não"}`}
                  {h.antes.moderada !== h.depois.moderada && ` · moderada: ${h.depois.moderada ? "sim" : "não"}`}
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
