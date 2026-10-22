import type { DossieCredito, PlanoDossie } from "@plataforma/api/catalogo";
import { useEffect, useState } from "react";
import { requisicao } from "../portal/api";

export default function DiagnosticoCredito({ dossie }: { dossie: DossieCredito }) {
  const [plano, setPlano] = useState<PlanoDossie | null>(null),
    [erro, setErro] = useState("");
  useEffect(() => {
    const abortar = new AbortController();
    requisicao<{ versao: number; plano: PlanoDossie }>(
      `/credito/${dossie.id}/diagnostico`,
      undefined,
      true,
      abortar.signal,
    )
      .then((r) => {
        if (abortar.signal.aborted) return;
        if (r.versao !== dossie.versao) throw new Error("O dossiê mudou. Recarregue a mesa.");
        setPlano(r.plano);
      })
      .catch((e) => {
        if (!abortar.signal.aborted)
          setErro(e instanceof Error ? e.message : "Não foi possível atualizar o diagnóstico.");
      });
    return () => abortar.abort();
  }, [dossie.id, dossie.versao]);
  return (
    <section className="credito-inteligencia" aria-label="Preparação automática do dossiê">
      <h2>Próximos passos calculados automaticamente</h2>
      <p>Conferência do estado cadastrado, sem leitura automática dos arquivos, concessão ou mudança de aprovação.</p>
      {erro ? (
        <p role="alert">{erro}</p>
      ) : !plano ? (
        <p role="status">Conferindo pendências…</p>
      ) : (
        <>
          <p>
            Versão {dossie.versao} · documentação conferida: {plano.prontidaoDocumental}%
          </p>
          <ul>
            {plano.acoes.map((a) => (
              <li key={a.codigo}>
                <strong>{a.titulo}</strong>: {a.motivo}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
