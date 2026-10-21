import { useCallback, useEffect, useState } from "react";

/**
 * "Cabe no meu bolso": renda e entrada que a pessoa informa uma vez (ficam só no
 * aparelho dela). Com elas o site estima a parcela de cada imóvel e o preço máximo.
 * Conta simplificada pelo SAC, sem seguros: é referência, não aprovação de crédito.
 */
export interface Bolso {
  renda: number;
  entrada: number;
}

const CHAVE = "imoveis-bolso";
const EVENTO = "bolso-mudou";

function ler(): Bolso | null {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE) ?? "null");
    return v && v.renda > 0 ? { renda: Number(v.renda), entrada: Number(v.entrada) || 0 } : null;
  } catch {
    return null;
  }
}

let atual: Bolso | null = ler();

export function useBolso() {
  const [bolso, setBolso] = useState<Bolso | null>(atual);
  useEffect(() => {
    const f = () => setBolso(atual);
    window.addEventListener(EVENTO, f);
    return () => window.removeEventListener(EVENTO, f);
  }, []);
  const definir = useCallback((b: Bolso | null) => {
    atual = b;
    try {
      if (b) localStorage.setItem(CHAVE, JSON.stringify(b));
      else localStorage.removeItem(CHAVE);
    } catch {
      /* sem armazenamento: vale só nesta visita */
    }
    window.dispatchEvent(new Event(EVENTO));
  }, []);
  return { bolso, definir };
}

const taxaMensal = (anual: number) => Math.pow(1 + anual / 100, 1 / 12) - 1;

/** Primeira parcela pelo SAC financiando o que falta da entrada (no mínimo 20% de entrada). */
export function parcelaEstimada(preco: number, taxaAnual: number, prazoMeses: number, entrada?: number): number {
  const ent = Math.max(entrada ?? 0, preco * 0.2);
  const financiado = Math.max(0, preco - ent);
  const i = taxaMensal(taxaAnual);
  return financiado / prazoMeses + financiado * i;
}

/**
 * Maior preço em que a primeira parcela fica em até 30% da renda.
 * Com entrada informada E: preço ≤ E + financiável e a entrada precisa ser ≥ 20% (preço ≤ 5E).
 * Sem entrada informada, supõe os 20% mínimos.
 */
export function precoMaximo(b: Bolso, taxaAnual: number, prazoMeses: number): number {
  const i = taxaMensal(taxaAnual);
  const financiavel = (0.3 * b.renda) / (1 / prazoMeses + i);
  const preco = b.entrada > 0 ? Math.min(b.entrada + financiavel, b.entrada / 0.2) : financiavel / 0.8;
  return Math.floor(preco / 1000) * 1000;
}
