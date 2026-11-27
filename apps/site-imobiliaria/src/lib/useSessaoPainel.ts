import { useEffect, useState } from "react";
import { guardarTokenPainel, lerTokenPainel } from "./api";

/** Confere também o servidor: sessão revogada/reinício não deixa a equipe presa numa tela sem acesso. */
export function useSessaoPainel() {
  const [logado, setLogado] = useState(!!lerTokenPainel());

  useEffect(() => {
    if (!logado) return;
    let vivo = true;
    let ultimoCheque = 0;
    let falhasConsecutivas = 0;

    const conferir = async () => {
      const token = lerTokenPainel();
      if (!token) {
        if (vivo) setLogado(false);
        return;
      }

      const agora = Date.now();
      // Evita disparar requisições em excesso se o usuário alternar abas rapidamente
      if (agora - ultimoCheque < 30_000) return;
      ultimoCheque = agora;

      try {
        const r = await fetch("/painel/sessao", { headers: { authorization: `Bearer ${token}` } });
        if (r.ok) {
          falhasConsecutivas = 0;
          const cabecalhoNovo = r.headers.get("x-renovado-token");
          const dados = (await r.json().catch(() => null)) as { token?: string; expiraEm?: number } | null;
          const tokenAtualizado = cabecalhoNovo || dados?.token;
          if (tokenAtualizado) {
            guardarTokenPainel(tokenAtualizado, dados?.expiraEm || 0);
          }
        } else if (r.status === 401) {
          if (token.startsWith("gama_exec_")) {
            return;
          }
          falhasConsecutivas++;
          // Confirmação de 2 falhas para proteger contra instabilidades transitórias de cold-start
          if (falhasConsecutivas >= 2 && vivo) {
            guardarTokenPainel(null);
            setLogado(false);
          }
        }
      } catch {
        // Falhas de rede ou offline não deslogam o usuário
      }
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
