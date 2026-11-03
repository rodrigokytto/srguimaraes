import type { portal } from "@plataforma/api/catalogo";
import { useState } from "react";
import { centavos, mensagemErroPortal, moeda, requisicao } from "./api";

type Apuracao = Awaited<ReturnType<typeof portal.apurarLocacao>>;
export default function DespesasLocacao({
  apuracao,
  atualizar,
  bloqueado,
  aoOcupar,
}: {
  apuracao: Apuracao;
  atualizar: () => Promise<void>;
  bloqueado: boolean;
  aoOcupar: (ocupado: boolean) => void;
}) {
  const [erro, setErro] = useState(""),
    [ocupado, setOcupado] = useState(false),
    [id, setId] = useState(() => crypto.randomUUID());
  const [historico, setHistorico] = useState<Awaited<ReturnType<typeof portal.historicoFechamentoLocacao>>>([]);
  const alvo = { contratoId: apuracao.contratoId, competencia: apuracao.competencia };
  async function acao(caminho: string, dados: unknown) {
    if (ocupado || bloqueado) throw new Error("Aguarde a operação em andamento.");
    setOcupado(true);
    aoOcupar(true);
    setErro("");
    try {
      await requisicao(caminho, dados, true);
      await atualizar();
    } catch (e) {
      setErro(mensagemErroPortal(e));
      throw e;
    } finally {
      setOcupado(false);
      aoOcupar(false);
    }
  }
  return (
    <section aria-label="Despesas e revisão do fechamento">
      <h3>Despesas da competência</h3>
      <p>
        Despesas pendentes impedem o fechamento. A aprovação exige outro usuário. Evidência e justificativa ficam
        registradas; nenhum pagamento é executado.
      </p>
      <form
        className="portal-form"
        aria-label="Registrar despesa da locação"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget,
            f = new FormData(form);
          let valorCentavos: number;
          try {
            valorCentavos = centavos(f.get("valor"));
          } catch (e) {
            setErro(e instanceof Error ? e.message : "Informe um valor válido.");
            return;
          }
          try {
            await acao("/locacao/despesas", {
              ...alvo,
              id,
              descricao: String(f.get("descricao")),
              valorCentavos,
              evidencia: String(f.get("evidencia")),
            });
            setId(crypto.randomUUID());
            form.reset();
          } catch (e) {
            setErro(mensagemErroPortal(e));
          }
        }}
      >
        <fieldset disabled={ocupado || bloqueado}>
          <legend>Nova despesa</legend>
          <label>
            Descrição da despesa
            <input name="descricao" minLength={3} maxLength={200} required />
          </label>
          <label>
            Valor da despesa (R$)
            <input name="valor" inputMode="decimal" required />
          </label>
          <label>
            Evidência da despesa
            <textarea name="evidencia" minLength={10} maxLength={500} required />
          </label>
          <button className="portal-botao" type="submit">
            Registrar despesa pendente
          </button>
        </fieldset>
      </form>
      {erro && <p role="alert">{erro}</p>}
      {apuracao.despesasPendentes > 0 && (
        <p role="status">{apuracao.despesasPendentes} despesa(s) aguardando decisão.</p>
      )}
      {apuracao.despesas.map((d) => (
        <article className="portal-documento" key={d.id}>
          <h4>{d.descricao}</h4>
          <p>
            {moeda(d.valorCentavos)} · {d.situacao} · revisão {d.revisao}
          </p>
          <p>Evidência: {d.evidencia}</p>
          <p>Registrada por {d.autor}</p>
          {d.decisao && (
            <p>
              Decisão de {d.decisao.ator}: {d.decisao.motivo}
            </p>
          )}
          {(d.situacao === "pendente" || d.situacao === "aprovada") && (
            <form
              className="portal-form"
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                try {
                  await acao("/locacao/despesas/decidir", {
                    id: d.id,
                    revisao: d.revisao,
                    acao: String(f.get("acao")),
                    motivo: String(f.get("motivo")),
                  });
                } catch {
                  /* erro exibido */
                }
              }}
            >
              <fieldset disabled={ocupado || bloqueado}>
                <legend>Decidir despesa</legend>
                <label>
                  Decisão sobre {d.descricao}
                  <select name="acao" defaultValue={d.situacao === "pendente" ? "aprovar" : "cancelar"}>
                    {d.situacao === "pendente" && (
                      <>
                        <option value="aprovar">Aprovar</option>
                        <option value="rejeitar">Rejeitar</option>
                      </>
                    )}
                    <option value="cancelar">Cancelar</option>
                  </select>
                </label>
                <label>
                  Justificativa da decisão
                  <textarea name="motivo" minLength={10} maxLength={500} required />
                </label>
                <button type="submit" className="portal-botao">
                  Registrar decisão
                </button>
              </fieldset>
            </form>
          )}
        </article>
      ))}
      {apuracao.fechamentoDesatualizado && !apuracao.reaberturaAutorizada && (
        <form
          className="portal-form"
          aria-label="Autorizar revisão do fechamento"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            try {
              await acao("/locacao/reabrir", {
                ...alvo,
                impressaoAnterior: apuracao.fechamentoImpressao,
                impressaoEsperada: apuracao.impressao,
                motivo: String(f.get("motivo")),
              });
            } catch {
              /* erro exibido */
            }
          }}
        >
          <fieldset disabled={ocupado || bloqueado}>
            <legend>Revisar fechamento anterior</legend>
            <p>Outro usuário deve conferir e autorizar a revisão. A versão anterior será preservada.</p>
            <label>
              Justificativa da reabertura
              <textarea name="motivo" required minLength={10} maxLength={500} />
            </label>
            <button type="submit" className="portal-botao">
              Autorizar reabertura para revisão
            </button>
          </fieldset>
        </form>
      )}
      <button
        type="button"
        className="portal-botao secundario"
        disabled={ocupado || bloqueado}
        onClick={async () => {
          setOcupado(true);
          aoOcupar(true);
          setErro("");
          try {
            setHistorico(await requisicao("/locacao/historico", alvo, true));
          } catch (e) {
            setErro(mensagemErroPortal(e));
          } finally {
            setOcupado(false);
            aoOcupar(false);
          }
        }}
      >
        Consultar versões do fechamento
      </button>
      <ul>
        {historico.map((h) => (
          <li key={h.revisao}>
            Revisão {h.revisao} · {new Date(h.em).toLocaleString("pt-BR")} · {h.autor}
          </li>
        ))}
      </ul>
    </section>
  );
}
