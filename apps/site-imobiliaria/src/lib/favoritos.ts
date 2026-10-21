import { useCallback, useEffect, useState } from "react";

/** Favoritos ficam só neste navegador (sem cadastro). */
const CHAVE = "imoveis-favoritos";
const EVENTO = "favoritos-mudaram";

function ler(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 30) : [];
  } catch {
    return [];
  }
}

function gravar(lista: string[]): void {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(lista));
  } catch {
    /* sem armazenamento: favoritos valem só nesta visita */
  }
  memoria = lista;
  window.dispatchEvent(new Event(EVENTO));
}

let memoria: string[] = ler();

export function useFavoritos() {
  const [lista, setLista] = useState<string[]>(memoria);
  useEffect(() => {
    const atualizar = () => setLista([...memoria]);
    window.addEventListener(EVENTO, atualizar);
    return () => window.removeEventListener(EVENTO, atualizar);
  }, []);
  const alternar = useCallback((codigo: string) => {
    gravar(memoria.includes(codigo) ? memoria.filter((c) => c !== codigo) : [codigo, ...memoria].slice(0, 30));
  }, []);
  return { lista, alternar, eFavorito: (codigo: string) => lista.includes(codigo) };
}
