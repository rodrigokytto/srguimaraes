import { useState } from "react";
import { useCarregar } from "../lib/marca";
import { moeda, requisicao } from "../portal/api";

type Fila = {
  integrado: boolean;
  motivo: string | null;
  empresaId: string;
  podeAnalisar: boolean;
  entradas: {
    entradaId?: string;
    id: string;
    origem: "proposta" | "mesa_portal";
    produto: string;
    valorBemCentavos: number;
    entradaCentavos: number;
    situacao: string;
    sincronizado: boolean;
  }[];
  nativos: { id: string; numero: string; etapa: string; valorBemCentavos: number }[];
};
const estados: Record<string, string> = {
  aguardando_integracao: "Aguardando integração documental",
  aguardando_vinculo_pessoa: "Vincular titular do Cliente 360 para análise",
  vinculado: "Vinculado à análise",
  revisao_pendente: "Alteração de origem exige revisão",
};
export default function FilaCreditoUnificada({
  selecionar,
  prepararCadastro,
  propostasPortal,
  versao,
}: {
  selecionar: (id: string) => void;
  prepararCadastro: (id: string) => void;
  propostasPortal: ReadonlyMap<string, { instituicao: string; preparavel: boolean }>;
  versao: string;
}) {
  const r = useCarregar(() => requisicao<Fila>("/credito/fila-unificada", undefined, true), [versao]);
  const [ocupado, setOcupado] = useState(false),
    [aviso, setAviso] = useState("");
  return (
    <section className="grupo-cartao" aria-label="Fila unificada de crédito">
      <h2 id="mesa-entradas" tabIndex={-1}>
        Fila unificada de crédito
      </h2>
      <p>
        Propostas do cliente, operação do portal e análise documental em uma fila. A decisão e o vínculo com o titular
        permanecem humanos.
      </p>
      {r.erro ? (
        <p role="alert">{r.erro}</p>
      ) : !r.dados ? (
        <p role="status">Consultando fila…</p>
      ) : (
        <>
          {r.dados.motivo && <p>{r.dados.motivo}</p>}
          <p>{r.dados.entradas.length + r.dados.nativos.length} entrada(s) na fila.</p>
          {r.dados.entradas.length > 0 && (
            <div className="credito-fila">
              {r.dados.entradas.map((e) => (
                <article className="credito-operacao" key={`${e.origem}:${e.id}`}>
                  <strong>
                    {e.origem === "mesa_portal" ? "Operação do portal" : "Proposta do cliente"} ·{" "}
                    {e.produto.replaceAll("_", " ")}
                  </strong>
                  {e.origem === "proposta" && propostasPortal.get(e.id)?.instituicao && (
                    <span>{propostasPortal.get(e.id)?.instituicao}</span>
                  )}
                  <span>{moeda(e.valorBemCentavos - e.entradaCentavos)}</span>
                  <span>{estados[e.situacao] ?? e.situacao}</span>
                  {r.dados?.integrado && !e.sincronizado && (
                    <small>Sincronização pendente; dados de origem preservados.</small>
                  )}
                  {r.dados?.podeAnalisar && e.entradaId && (
                    <a
                      className="portal-botao secundario"
                      href={`/plataforma/analise-credito?entrada=${e.entradaId}&empresa=${r.dados.empresaId}`}
                    >
                      Vincular titular e abrir análise
                    </a>
                  )}
                  {e.origem === "mesa_portal" ? (
                    <button type="button" className="portal-botao secundario" onClick={() => selecionar(e.id)}>
                      Abrir operação
                    </button>
                  ) : propostasPortal.get(e.id)?.preparavel ? (
                    <button type="button" className="portal-botao secundario" onClick={() => prepararCadastro(e.id)}>
                      Preparar dossiê
                    </button>
                  ) : (
                    <a className="portal-botao secundario" href="/plataforma/portal-clientes">
                      Abrir proposta no portal
                    </a>
                  )}
                </article>
              ))}
            </div>
          )}
          {r.dados.nativos.map((d) => (
            <article key={d.id}>
              <strong>{d.numero}</strong> · {d.etapa} · {moeda(d.valorBemCentavos)}{" "}
              <a href={`/plataforma/analise-credito?dossie=${d.id}`}>Abrir análise documental</a>
            </article>
          ))}
          {r.dados.integrado && (
            <button
              type="button"
              disabled={ocupado}
              className="portal-botao secundario"
              onClick={async () => {
                setOcupado(true);
                try {
                  const v = await requisicao<{
                    sincronizados: number;
                    pendente: boolean;
                    relacionamento?: { sincronizados: number; semVinculo: number; falhas: number; pendente: boolean };
                  }>("/credito/sincronizar-fila", {}, true);
                  setAviso(
                    `${v.sincronizados} entrada(s) na análise. ` +
                      (v.relacionamento
                        ? `${v.relacionamento.sincronizados} andamento(s) no CRM e Cliente 360; ${v.relacionamento.semVinculo} sem vínculo confirmado; ${v.relacionamento.falhas} pendente(s) de reprocessamento. `
                        : "") +
                      (v.pendente ? "Há pendências na análise documental. " : "") +
                      "Sem aprovação bancária automática.",
                  );
                  r.recarregar();
                } catch {
                  setAviso("Não foi possível sincronizar. Dados de origem preservados.");
                } finally {
                  setOcupado(false);
                }
              }}
            >
              {ocupado ? "Sincronizando…" : "Sincronizar entradas para análise"}
            </button>
          )}
        </>
      )}
      <p role="status">{aviso}</p>
    </section>
  );
}
