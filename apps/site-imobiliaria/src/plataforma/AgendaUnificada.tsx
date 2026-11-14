import { lazy, Suspense, useState } from "react";
import AgendaOperacional from "./AgendaOperacional";

const Atendimento = lazy(() => import("../painel/gestao/Atendimento"));
export default function AgendaUnificada() {
  const [aba, setAba] = useState<"equipe" | "visitas">("equipe");
  return (
    <div className="agenda-unificada-real">
      <nav className="agenda-navegacao" aria-label="Visão da agenda">
        <button type="button" aria-pressed={aba === "equipe"} onClick={() => setAba("equipe")}>
          Compromissos da equipe
        </button>
        <button type="button" aria-pressed={aba === "visitas"} onClick={() => setAba("visitas")}>
          Visitas do CRM
        </button>
      </nav>
      {aba === "equipe" ? (
        <AgendaOperacional />
      ) : (
        <Suspense fallback={<p role="status">Carregando visitas…</p>}>
          <Atendimento modo="agenda" />
        </Suspense>
      )}
    </div>
  );
}
