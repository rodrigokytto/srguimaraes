import { useEffect } from "react";
/** Originais ficam apenas na memória até salvar. Não copiar arquivos privados para armazenamento local. */
export function useArquivoPendente(pendente: boolean) {
  useEffect(() => {
    if (!pendente) return;
    const avisar = (evento: BeforeUnloadEvent) => {
      evento.preventDefault();
      evento.returnValue = "";
    };
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [pendente]);
}
