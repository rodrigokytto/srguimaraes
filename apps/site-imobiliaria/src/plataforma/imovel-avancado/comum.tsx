/** Peças comuns das telas de imóvel avançado (crédito, tour 360°, investimento, bairro e condomínio). */
import { useEffect, useState } from "react";
import { lerTokenPainel } from "../../lib/api";
import { chamar } from "../operacao/api";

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

/** Imóveis do acervo da empresa (código e título), para escolher nas abas. */
export function useAcervo() {
  const [imoveis, setImoveis] = useState<{ codigo: string; titulo: string }[]>([]);
  useEffect(() => {
    chamar<{ imoveis: { codigo: string; titulo: string }[] }>("/api/imobiliaria/tour360").then(
      (r) => r.ok && setImoveis(r.dados.imoveis),
    );
  }, []);
  return imoveis;
}

export function EscolhaImovel({ valor, aoMudar }: { valor: string; aoMudar: (codigo: string) => void }) {
  const imoveis = useAcervo();
  return (
    <label>
      Imóvel do acervo
      <select value={valor} onChange={(e) => aoMudar(e.target.value)}>
        <option value="">Escolha…</option>
        {imoveis.map((i) => (
          <option key={i.codigo} value={i.codigo}>
            {i.codigo} · {i.titulo}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Abre um HTML autenticado (relatório) numa nova janela para ler ou imprimir em PDF. */
export async function abrirHtmlAutenticado(url: string): Promise<string | null> {
  const token = lerTokenPainel();
  const r = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!r.ok) return `Falha (${r.status}).`;
  const blob = new Blob([await r.text()], { type: "text/html" });
  window.open(URL.createObjectURL(blob), "_blank", "noopener");
  return null;
}
