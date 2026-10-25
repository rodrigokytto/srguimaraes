import { type FormEvent, useState } from "react";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { lerTokenPainel } from "../lib/api";

type Diagnostico = {
  conta: { http: number; ativa: boolean | null };
  aplicacao: {
    http: number;
    ativa: boolean | null;
    modoTeste: boolean | null;
    certificada: boolean | null;
    escopos: string[];
  };
};
const estado = (v: boolean | null) => (v === null ? "Não informado" : v ? "Sim" : "Não");
export default function DiagnosticoMercadoLivre() {
  const pode = temPermissao(useAmbiente(), "automacao.administrar");
  const [ocupado, setOcupado] = useState(false),
    [dados, setDados] = useState<Diagnostico | null>(null),
    [erro, setErro] = useState("");
  async function conferir(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setOcupado(true);
    setErro("");
    setDados(null);
    try {
      const r = await fetch("/painel/mercadolivre/diagnostico", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${lerTokenPainel() ?? ""}` },
        body: JSON.stringify({ confirmado: true }),
      });
      if (!r.ok) {
        setErro(
          r.status === 429
            ? "Aguarde um minuto entre diagnósticos."
            : "Não foi possível conferir os metadados. A conexão pode precisar de reautorização.",
        );
        return;
      }
      setDados(await r.json());
    } catch {
      setErro("Diagnóstico indisponível; nenhuma configuração foi alterada.");
    } finally {
      setOcupado(false);
    }
  }
  return (
    <section aria-label="Diagnóstico de acesso Mercado Livre">
      <h3>Conferir acesso da conta e da aplicação</h3>
      <p>
        Consulta somente estado e permissões da aplicação. Não altera escopos, listas de IP ou a conta; não mostra
        identidade, senha, segredo ou tokens.
      </p>
      <form onSubmit={conferir}>
        <fieldset disabled={!pode || ocupado}>
          <label>
            <input required type="checkbox" /> Confirmo a consulta de metadados de acesso da aplicação desta empresa.
          </label>
          <button type="submit">{ocupado ? "Conferindo acesso…" : "Verificar acesso da aplicação"}</button>
        </fieldset>
      </form>
      {erro && <p role="alert">{erro}</p>}
      {dados && (
        <div role="status">
          <p>
            Conta: consulta HTTP {dados.conta.http} · ativa: {estado(dados.conta.ativa)}.
          </p>
          <p>
            Aplicação: consulta HTTP {dados.aplicacao.http} · ativa: {estado(dados.aplicacao.ativa)} · modo de teste:{" "}
            {estado(dados.aplicacao.modoTeste)} · certificada: {estado(dados.aplicacao.certificada)}.
          </p>
          <p>
            Permissões informadas pelo provedor: {dados.aplicacao.escopos.join(", ") || "Não informadas nesta consulta"}
            .
          </p>
          <p>
            Este resultado não habilita coleta nem comprova acesso a anúncios de terceiros. Confira no DevCenter
            permissões funcionais, restrições de IP e validações da conta. O teste do anúncio abaixo separa leitura e
            frete.
          </p>
        </div>
      )}
    </section>
  );
}
