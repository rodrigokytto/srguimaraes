import { useState } from "react";
import { api, mensagemErro, SITE } from "../lib/api";
import { centavos, moeda } from "./api";

type Resultado = Awaited<ReturnType<typeof api.portal.locacao.simularRepasse.mutate>>;
export default function SimulacaoRepasse({ id, revisao }: { id: string; revisao: number }) {
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  return (
    <details className="portal-card">
      <summary>Simular divisão do repasse</summary>
      <p>Usa a revisão {revisao} salva. Os valores abaixo são hipóteses, não recebimentos conciliados.</p>
      <p>Taxa fixa e primeira locação são consideradas integralmente. Tributos e pagamentos não são calculados.</p>
      <form
        className="portal-form"
        aria-label="Simulação de repasse"
        onChange={() => {
          setResultado(null);
          setErro("");
        }}
        onSubmit={async (e) => {
          e.preventDefault();
          if (ocupado) return;
          const f = new FormData(e.currentTarget);
          setOcupado(true);
          setErro("");
          setResultado(null);
          try {
            setResultado(
              await api.portal.locacao.simularRepasse.mutate({
                site: SITE,
                id,
                revisao,
                valores: {
                  recebidoCentavos: centavos(f.get("recebido")),
                  despesasCentavos: centavos(f.get("despesas")),
                  primeiraLocacao: f.get("primeira") === "on",
                },
              }),
            );
          } catch (e) {
            setErro(mensagemErro(e));
          } finally {
            setOcupado(false);
          }
        }}
      >
        <fieldset disabled={ocupado}>
          <legend>Valores para conferência</legend>
          <label>
            Recebimento hipotético (R$)
            <input name="recebido" inputMode="decimal" required placeholder="0,00" />
          </label>
          <label>
            Despesas hipotéticas (R$)
            <input name="despesas" inputMode="decimal" required defaultValue="0,00" />
          </label>
          <label>
            <input name="primeira" type="checkbox" />
            Incluir taxa da primeira locação
          </label>
          <button type="submit" className="portal-botao">
            {ocupado ? "Calculando…" : "Conferir divisão"}
          </button>
        </fieldset>
        {erro && <p role="alert">{erro}</p>}
      </form>
      {resultado && (
        <section aria-label="Resultado da simulação de repasse" aria-live="polite">
          <h3>Simulação · revisão {resultado.revisao}</h3>
          <p>{resultado.aviso}</p>
          <dl>
            <dt>Recebimento informado</dt>
            <dd>{moeda(resultado.recebidoCentavos)}</dd>
            <dt>Administração</dt>
            <dd>{moeda(resultado.administracaoCentavos)}</dd>
            <dt>Primeira locação</dt>
            <dd>{moeda(resultado.primeiraLocacaoCentavos)}</dd>
            <dt>Despesas informadas</dt>
            <dd>{moeda(resultado.despesasCentavos)}</dd>
            <dt>Líquido simulado</dt>
            <dd>{moeda(resultado.liquidoCentavos)}</dd>
          </dl>
          <ul>
            {resultado.proprietarios.map((p, i) => (
              <li key={p.id}>
                <a href={`/plataforma/cliente-360/${p.id}`}>Abrir cadastro do locador {i + 1}</a>:{" "}
                {moeda(p.valorCentavos)}
              </li>
            ))}
          </ul>
        </section>
      )}
    </details>
  );
}
