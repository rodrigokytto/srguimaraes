import { type MutableRefObject, useEffect } from "react";
import { useBlocker } from "react-router-dom";
export function useAvisoSaida(pendente: boolean) {
  useEffect(() => {
    if (!pendente) return;
    const avisar = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [pendente]);
}
/** A confirmação acontece antes da troca da rota, inclusive no botão Voltar do navegador. */
export default function ProtecaoSaida({ pendente, salvo }: { pendente: boolean; salvo?: MutableRefObject<boolean> }) {
  useAvisoSaida(pendente && !salvo?.current);
  useEffect(() => {
    const sair = (e: Event) => {
      if (pendente && !salvo?.current && !window.confirm("Há alterações pendentes. Sair sem guardar?"))
        e.preventDefault();
    };
    window.addEventListener("casanova-antes-sair", sair);
    return () => window.removeEventListener("casanova-antes-sair", sair);
  }, [pendente, salvo]);
  const bloqueio = useBlocker(() => pendente && !salvo?.current);
  useEffect(() => {
    if (bloqueio.state !== "blocked") return;
    if (window.confirm("Há alterações sem proteção local ou gravação no CRM. Sair e descartar essas alterações?"))
      bloqueio.proceed();
    else bloqueio.reset();
  }, [bloqueio]);
  return null;
}
