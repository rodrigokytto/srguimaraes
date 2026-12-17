import { type MutableRefObject, useEffect, useLayoutEffect, useRef } from "react";
import { useBlocker } from "react-router-dom";

/** O registro contém só verificações booleanas, nunca conteúdo de cliente ou documento. */
const pendencias = new Map<symbol, () => boolean>();
const temPendencia = () => Array.from(pendencias.values()).some((verificar) => verificar());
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
/** Uma única barreira protege todos os formulários e originais em memória da plataforma. */
export function GuardiaoEdicoes() {
  const bloqueio = useBlocker(temPendencia);
  useEffect(() => {
    const sair = (e: Event) => {
      if (temPendencia() && !window.confirm("Há alterações ou originais pendentes. Sair sem guardar?"))
        e.preventDefault();
    };
    const recarregar = (e: BeforeUnloadEvent) => {
      if (temPendencia()) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("guimaraes-antes-sair", sair);
    window.addEventListener("beforeunload", recarregar);
    return () => {
      window.removeEventListener("guimaraes-antes-sair", sair);
      window.removeEventListener("beforeunload", recarregar);
    };
  }, []);
  useEffect(() => {
    if (bloqueio.state !== "blocked") return;
    if (
      window.confirm("Há alterações ou originais sem gravação no CRM. Sair e descartar o que está pendente nesta tela?")
    )
      bloqueio.proceed();
    else bloqueio.reset();
  }, [bloqueio]);
  return null;
}
export default function ProtecaoSaida({ pendente, salvo }: { pendente: boolean; salvo?: MutableRefObject<boolean> }) {
  const chave = useRef(Symbol("edicao"));
  useLayoutEffect(() => {
    const id = chave.current;
    pendencias.set(id, () => pendente && !salvo?.current);
    return () => {
      pendencias.delete(id);
    };
  }, [pendente, salvo]);
  return null;
}
