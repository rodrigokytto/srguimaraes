import type { ImovelAdmin } from "../lib/api";
import casasIniciais from "./casas-concorrentes-tga.json";
import imoveisNossosIniciais from "./imoveis-nossos-tga.json";

export interface AnuncioConcorrente {
  id: string;
  fonte: string;
  titulo: string;
  url: string;
  bairro: string;
  tipo: string;
  operacao: "venda" | "locacao" | "aluguel" | string;
  preco: number;
  area: number;
  quartos: number;
  banheiros: number;
  vagas: number;
  observadoEm: string;
}

export const CASAS_CONCORRENTES_INICIAIS: AnuncioConcorrente[] = casasIniciais as AnuncioConcorrente[];
export const IMOVEIS_NOSSOS_INICIAIS: ImovelAdmin[] = imoveisNossosIniciais as ImovelAdmin[];

export const NOMES_CONCORRENTES: Record<string, string> = {
  acervo: "Casa Nova Imóveis",
  pompeu: "Pompeu Imobiliária",
  "edna-telles": "Edna Telles Imóveis",
  realize: "Realize Imóveis TGA",
  andry: "Andry Imobiliária",
  "ai-achei": "Ai Achei Imóveis",
  "mais-imoveis": "Mais Imóveis Tangará",
  kcf: "KCF Imobiliária",
  denilson: "Denilson Imóveis",
  "diego-rocha": "Diego Rocha Imóveis",
  brolio: "Brólio Imóveis",
  vivareal_arquivo: "VivaReal (Mercado)",
  casarao: "Casarão Imóveis",
  "portal-cerrado": "Portal Cerrado Imóveis",
  golin: "Golin Imóveis",
  casaecia: "Casa & Cia Imóveis",
  mp: "MP Imóveis",
  kalari: "Kalari Imóveis",
  caixa: "Caixa Imóveis",
  hc: "HC Imóveis",
  fv: "FV Imóveis",
  consorte: "Consorte Imóveis",
};

export function obterNomeConcorrente(fonte: string): string {
  return NOMES_CONCORRENTES[fonte] || fonte.toUpperCase();
}

export function normalizarBairroTga(b: string | null | undefined): string {
  if (!b) return "Centro";
  const s = b.trim();
  const up = s.toUpperCase();
  if (up.includes("TARUM")) return "Jardim Tarumã";
  if (up.includes("CENTRO")) return "Centro";
  if (up.includes("BOSQUE")) return "Parque do Bosque";
  if (up.includes("MATA")) return "Parque da Mata";
  if (up.includes("BOA VISTA")) return "Altos da Boa Vista";
  if (up.includes("BURITIS")) return "Jardim Buritis";
  if (up.includes("EUROPA")) return "Jardim Europa";
  if (up.includes("ITÁLIA") || up.includes("ITALIA")) return "Jardim Itália";
  if (up.includes("SÃO PAULO") || up.includes("SAO PAULO")) return "Jardim São Paulo";
  if (up.includes("ACÁCIA") || up.includes("ACACIA")) return "Jardim Acácia";
  if (up.includes("FLORIZA")) return "Jardim Floriza";
  if (up.includes("VILA ALTA")) return "Vila Alta";
  if (up.includes("SHANGRI")) return "Jardim Shangri-lá";
  if (up.includes("GEMAS")) return "Parque das Gemas";
  if (up.includes("TANGARÁ II") || up.includes("TANGARA II")) return "Jardim Tangará II";
  if (up.includes("TANAKA")) return "Jardim Tanaka";
  if (up.includes("MONTE CARLO")) return "Monte Carlo";
  if (up.includes("IPÊ") || up.includes("IPES")) return "Jardim dos Ipês";
  if (up.includes("UNIVERSIT")) return "Parque Universitário";
  if (up.includes("REALIZE")) return "Jardim Realize";
  if (up.includes("MORADA DO SOL")) return "Jardim Morada do Sol";
  if (up.includes("RIO PRETO")) return "Jardim Rio Preto";
  return s;
}
