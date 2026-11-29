/** Peças comuns das telas de imóvel avançado (crédito, tour 360°, investimento, bairro e condomínio). */
import { useState } from "react";

export type Aviso = { tipo: "erro" | "ok" | "info"; texto: string } | null;

export function useAviso() {
  const [aviso, setAviso] = useState<Aviso>(null);
  const caixa = aviso ? <div className={`op-aviso ${aviso.tipo}`}>{aviso.texto}</div> : null;
  return { setAviso, caixa };
}

export const reais = (v: number | null | undefined) =>
  typeof v === "number"
    ? v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 2 })
    : "—";
export const centavos = (c: number | null | undefined) => (typeof c === "number" ? reais(c / 100) : "—");
export const dataHoraBr = (iso: string) => new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" });
export const diaBr = (d: string) => d.slice(0, 10).split("-").reverse().join("/");
/** "1.234,56" ou "1234.56" → número; vazio ou inválido → null. */
export const numeroBr = (t: string): number | null => {
  const limpo = t.trim();
  if (!limpo) return null;
  const n = Number(limpo.includes(",") ? limpo.replace(/\./g, "").replace(",", ".") : limpo);
  return Number.isFinite(n) ? n : null;
};

/** Lê um arquivo do navegador como base64 (sem o prefixo data:). */
export function lerBase64(arquivo: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(String(leitor.result).replace(/^data:[^,]*,/, ""));
    leitor.onerror = () => reject(leitor.error);
    leitor.readAsDataURL(arquivo);
  });
}
