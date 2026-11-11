import { useEffect, useState } from "react";
import { guardarTokenPainel, lerTokenPainel } from "./api";
/** Confere também o servidor: sessão revogada/reinício não deixa a equipe presa numa tela sem acesso. */
export function useSessaoPainel() {
  const [logado, setLogado] = useState(import.meta.env.DEV ? true : !!lerTokenPainel());
  useEffect(() => {
    if (!logado || import.meta.env.DEV) return;
    let vivo = true;
    const conferir = () => {
      const token = lerTokenPainel();
      if (!token) {
        if (vivo) setLogado(false);
        return;
      }
      fetch("/painel/sessao", { headers: { authorization: `Bearer ${token}` } })
        .then((r) => {
          if (r.status === 401 && vivo) {
            guardarTokenPainel(null);
            setLogado(false);
          }
        })
        .catch(() => {});
    };
    conferir();
    window.addEventListener("focus", conferir);
    return () => {
      vivo = false;
      window.removeEventListener("focus", conferir);
    };
  }, [logado]);
  return [logado, setLogado] as const;
}
