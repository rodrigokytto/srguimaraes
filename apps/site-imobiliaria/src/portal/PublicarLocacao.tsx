import { useState } from "react";
import { api, mensagemErro, SITE } from "../lib/api";
import type { ResumoPortal } from "./api";

type Cadastro = NonNullable<Awaited<ReturnType<typeof api.portal.locacao.obter.query>>>;
export default function PublicarLocacao({
  cadastro,
  resumo,
  atualizar,
}: {
  cadastro: Cadastro;
  resumo: ResumoPortal;
  atualizar: () => Promise<void>;
}) {
  const [erro, setErro] = useState(""),
    [mensagem, setMensagem] = useState(""),
    [ocupado, setOcupado] = useState(false);
  const partes = new Set(cadastro.partes.filter((p) => p.papel === "locatario").map((p) => p.pessoaId));
  const clientes = resumo.clientes.filter(
    (c) => c.ativo && c.papel === "locatario" && c.pessoaId && partes.has(c.pessoaId),
  );
  return (
    <details className="portal-card">
      <summary>Publicar cópia do contrato no portal</summary>
      <p>
        Usa a revisão {cadastro.revisao} salva. A cópia publicada não poderá ser sobrescrita. Confirmação, assinatura e
        emissão bancária são etapas separadas.
      </p>
      {!clientes.length ? (
        <p>Cadastre na aba Clientes um acesso de locatário vinculado à mesma pessoa do Cliente 360.</p>
      ) : (
        <form
          className="portal-form"
          aria-label="Publicação da locação"
          onSubmit={async (e) => {
            e.preventDefault();
            if (ocupado) return;
            const f = new FormData(e.currentTarget);
            setErro("");
            setMensagem("");
            setOcupado(true);
            try {
              const r = await api.portal.locacao.publicar.mutate({
                site: SITE,
                id: cadastro.id,
                revisao: cadastro.revisao,
                clienteId: String(f.get("cliente")),
                titulo: String(f.get("titulo")),
                texto: String(f.get("texto")),
                primeiraCompetencia: String(f.get("competencia")),
              });
              setMensagem(
                `Cópia ${r.referencia} publicada. Confira as condições na lista de contratos antes de gerar mensalidades.`,
              );
              await atualizar();
            } catch (e) {
              setErro(mensagemErro(e));
            } finally {
              setOcupado(false);
            }
          }}
        >
          <fieldset disabled={ocupado}>
            <legend>Cópia para conferência</legend>
            <label>
              Acesso do locatário
              <select name="cliente" required>
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Título da cópia
              <input name="titulo" required minLength={2} defaultValue={cadastro.referencia} />
            </label>
            <label>
              Primeira competência contratada
              <input name="competencia" type="month" required defaultValue={cadastro.inicio?.slice(0, 7)} />
            </label>
            <p>A taxa da primeira locação será considerada nessa competência. Não há proporcionalidade automática.</p>
            <label>
              Texto contratual revisado
              <textarea name="texto" required minLength={10} maxLength={100000} />
            </label>
            <button type="submit" className="portal-botao">
              {ocupado ? "Publicando…" : "Publicar cópia para conferência"}
            </button>
          </fieldset>
        </form>
      )}
      {erro && <p role="alert">{erro}</p>}
      {mensagem && <p role="status">{mensagem}</p>}
    </details>
  );
}
