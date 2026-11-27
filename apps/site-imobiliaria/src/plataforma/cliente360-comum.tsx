import type { ReactNode } from "react";

/** Rótulos e peças visuais compartilhados pelas telas do Cliente 360. */
export const BASE = "/plataforma/cliente-360";

const ehGamaAmbiente = () => {
  if (typeof window === "undefined") return false;
  const h = window.location.hostname.toLowerCase();
  return h.includes("gama") || h.includes("domus");
};

export const EMPRESA: Record<string, string> = {
  get imobiliaria() {
    return ehGamaAmbiente() ? "Gama Patrimonial" : "Imobiliária";
  },
  get otica() {
    return ehGamaAmbiente() ? "Soluções Financeiras & Crédito" : "Ótica";
  },
  get construtora() {
    return ehGamaAmbiente() ? "Gestão de Ativos & Patrimônio" : "Construtora";
  },
  get consorcio() {
    return "Gama Consórcios";
  },
  get gama() {
    return "Gama Patrimonial";
  },
  get patrimonial() {
    return "Gama Patrimonial";
  },
  outra: "Outra",
};

export const SCORE: Record<string, string> = {
  rfm: "RFM",
  get recompra_otica() {
    return ehGamaAmbiente() ? "Propensão a Consórcio & Crédito" : "Recompra na ótica";
  },
  compra_locacao: "Compra ou locação de imóvel",
  risco_churn: "Risco de deixar o grupo",
};

export const FAIXA: Record<string, string> = {
  campeao: "Campeão",
  fiel: "Fiel",
  em_risco: "Em risco",
  novo: "Novo",
  hibernando: "Hibernando",
  regular: "Regular",
  alta: "Alta",
  media: "Média",
  baixa: "Baixa",
};

export const faixaQualidade = (q: number) => (q >= 75 ? "boa" : q >= 45 ? "media" : "baixa");

export function Qualidade({ valor }: { valor: number }) {
  return (
    <span className={`c360-qualidade ${faixaQualidade(valor)}`}>
      <span className="c360-barra" aria-hidden="true">
        <span style={{ width: `${valor}%` }} />
      </span>
      <span>
        {valor}
        <span className="so-leitor"> de 100</span>
      </span>
    </span>
  );
}

export function Chip({ children, tom }: { children: ReactNode; tom?: string }) {
  return <span className={`c360-chip ${tom ?? ""}`}>{children}</span>;
}
