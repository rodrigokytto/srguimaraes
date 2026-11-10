import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import { lerTokenPainel, MODO_ESTATICO } from "./api";
export interface Ambiente {
  revisao: string;
  commit: string;
  usuarioId?: string;
  armazenamento: { imobiliaria: "postgres" | "arquivo" | "memoria"; grupo: "postgres" | "memoria" };
  modulos: string[];
  permissoes: string[];
  agendamentoSolicitado: boolean;
}
const ContextoAmbiente = createContext<Ambiente | null>(null);
export function ProvedorAmbiente({ children }: { children: ReactNode }) {
  const [ambiente, setAmbiente] = useState<Ambiente | null>(null);
  useEffect(() => {
    if (MODO_ESTATICO) return;
    let vivo = true;
    fetch("/painel/ambiente", { headers: { authorization: `Bearer ${lerTokenPainel() ?? ""}` } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (vivo) setAmbiente(d);
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, []);
  return <ContextoAmbiente.Provider value={ambiente}>{children}</ContextoAmbiente.Provider>;
}
export const useAmbiente = () => useContext(ContextoAmbiente);
export function temPermissao(ambiente: Ambiente | null, permissao: string) {
  return !!ambiente && (ambiente.permissoes.includes("*") || ambiente.permissoes.includes(permissao));
}
