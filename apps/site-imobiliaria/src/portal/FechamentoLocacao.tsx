import type { portal } from "@plataforma/api/catalogo";
import { useState } from "react";
import { mensagemErroPortal, moeda, type ResumoPortal, requisicao } from "./api";

import DespesasLocacao from "./DespesasLocacao";

type Apuracao = Awaited<ReturnType<typeof portal.apurarLocacao>>;
export default function FechamentoLocacao({ resumo }: { resumo: ResumoPortal }) {
  const [apuracao, setApuracao] = useState<Apuracao | null>(null),
    [erro, setErro] = useState(""),
    [mensagem, setMensagem] = useState(""),
    [ocupado, setOcupado] = useState(false);
  const contratos = resumo.contratos.filter((c) => c.locacaoOrigem && c.confirmacao);
  return (
    <section className="portal-card" aria-label="Fechamento locatício">
      <h2>Fechamento locatício por competência</h2>
      <p>
        Lê liquidações e estornos registrados. Valores de origem manual continuam identificados. Não transfere dinheiro:
        fiscal e autorização de repasse ainda precisam ser conferidos.
      </p>
      {!contratos.length ? (
        <p>Publique e confira uma cópia vinculada ao cadastro locatício para apurar os recebimentos.</p>
      ) : (
        <form
          className="portal-form"
          onChange={() => {
            setApuracao(null);
            setMensagem("");
            setErro("");
          }}
          onSubmit={async (e) => {
            e.preventDefault();
            if (ocupado) return;
            const f = new FormData(e.currentTarget);
            setOcupado(true);
            setErro("");
            setMensagem("");
            setApuracao(null);
            try {
              setApuracao(
                await requisicao<Apuracao>(
                  "/locacao/apurar",
                  { contratoId: String(f.get("contrato")), competencia: String(f.get("competencia")) },
                  true,
                ),
              );
            } catch (e) {
              setErro(mensagemErroPortal(e));
            } finally {
              setOcupado(false);
            }
          }}
        >
          <fieldset disabled={ocupado}>
            <legend>Consultar competência</legend>
            <label>
              Contrato vinculado
              <select name="contrato" required>
                {contratos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.referencia}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Competência para fechamento
              <input name="competencia" type="month" required />
            </label>
            <button type="submit" className="portal-botao">
              Apurar recebimentos
            </button>
          </fieldset>
        </form>
      )}
      {erro && <p role="alert">{erro}</p>}
      {mensagem && <p role="status">{mensagem}</p>}
      {apuracao && (
        <div aria-live="polite">
          <p>
            Competência {apuracao.competencia} · versão de origem {apuracao.origemRevisao}
          </p>
          <p>
            Mensalidade: {moeda(apuracao.valorCentavos)} · recebido após estornos: {moeda(apuracao.recebidoCentavos)}
          </p>
          <ul>
            {apuracao.movimentos.map((m) => (
              <li key={m.id}>
                {m.data} · {m.tipo} · {moeda(m.valorCentavos)} · origem {m.origem === "equipe" ? "manual" : "provedor"}
              </li>
            ))}
          </ul>
          {apuracao.pendencia && <p role="alert">{apuracao.pendencia}</p>}
          {apuracao.resultado && (
            <>
              <p>
                Administração: {moeda(apuracao.resultado.administracaoCentavos)} · taxa inicial:{" "}
                {moeda(apuracao.resultado.primeiraLocacaoCentavos)}
              </p>
              <p>Despesas aprovadas: {moeda(apuracao.resultado.despesasCentavos)}</p>
              <p>Líquido antes de tributos: {moeda(apuracao.resultado.liquidoCentavos)}</p>
            </>
          )}
          {apuracao.reaberturaAutorizada && (
            <p>Reabertura autorizada para os dados atuais. Confira e registre a nova versão.</p>
          )}
          {apuracao.fechamentoDesatualizado && !apuracao.reaberturaAutorizada ? (
            <p role="alert">
              Fechamento desatualizado: houve alteração nos movimentos. Revisão e ajuste necessários; não efetue
              repasse.
            </p>
          ) : apuracao.fechamentoId ? (
            <p>Fechamento preliminar registrado; aguarda fiscal e autorização.</p>
          ) : (
            <button
              type="button"
              className="portal-botao"
              disabled={
                ocupado ||
                !apuracao.resultado ||
                apuracao.despesasPendentes > 0 ||
                apuracao.recebidoCentavos !== apuracao.valorCentavos
              }
              onClick={async () => {
                setOcupado(true);
                setErro("");
                try {
                  await requisicao(
                    "/locacao/fechar",
                    {
                      contratoId: apuracao.contratoId,
                      competencia: apuracao.competencia,
                      impressaoEsperada: apuracao.impressao,
                    },
                    true,
                  );
                  setApuracao(
                    await requisicao<Apuracao>(
                      "/locacao/apurar",
                      { contratoId: apuracao.contratoId, competencia: apuracao.competencia },
                      true,
                    ),
                  );
                  setMensagem("Fechamento preliminar registrado. Nenhum pagamento foi realizado.");
                } catch (e) {
                  setErro(mensagemErroPortal(e));
                } finally {
                  setOcupado(false);
                }
              }}
            >
              Registrar fechamento preliminar
            </button>
          )}
          <DespesasLocacao
            key={`${apuracao.contratoId}:${apuracao.competencia}`}
            apuracao={apuracao}
            bloqueado={ocupado}
            aoOcupar={setOcupado}
            atualizar={async () => {
              setApuracao(
                await requisicao<Apuracao>(
                  "/locacao/apurar",
                  { contratoId: apuracao.contratoId, competencia: apuracao.competencia },
                  true,
                ),
              );
            }}
          />
        </div>
      )}
    </section>
  );
}
