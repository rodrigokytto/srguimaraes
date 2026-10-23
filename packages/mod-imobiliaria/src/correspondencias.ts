import type { FiltrosBusca, TipoImovel } from "./tipos.ts";

/** Só atributos públicos declarados pela origem; campo ausente nunca satisfaz uma exigência. */
export interface OfertaComparavel {
  id: string;
  origem: "construtora" | "leiloes";
  versao: string;
  cidade: string;
  tipo: TipoImovel | null;
  operacao: "venda" | "locacao" | "leilao";
  preco: number;
  observadoEm: string;
  disponivel: boolean;
  link?: string;
  naturezaPreco?: "anunciado" | "tabela";
  bairro?: string;
  quartos?: number;
  suites?: number;
  vagas?: number;
  area?: number;
  aceitaFinanciamento?: boolean;
  mcmv?: boolean;
  caracteristicas?: string[];
}
const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
export function correspondeOferta(f: FiltrosBusca, o: OfertaComparavel, agora: Date): boolean {
  const idade = agora.getTime() - Date.parse(o.observadoEm);
  if (
    !o.disponivel ||
    !Number.isFinite(idade) ||
    idade < 0 ||
    idade > 30 * 86400000 ||
    !Number.isFinite(o.preco) ||
    o.preco <= 0
  )
    return false;
  // Encomenda de venda não autoriza sugerir arrematação ou locação como se fosse venda convencional.
  if (o.operacao === "leilao" || (f.finalidade && (f.finalidade === "aluguel" ? "locacao" : "venda") !== o.operacao))
    return false;
  if (f.cidade && normalizar(f.cidade) !== normalizar(o.cidade)) return false;
  if (f.tipos?.length && (!o.tipo || !f.tipos.includes(o.tipo))) return false;
  if (f.bairros?.length && (!o.bairro || !f.bairros.some((b) => normalizar(b) === normalizar(o.bairro!)))) return false;
  if (f.precoMin !== undefined && o.preco < f.precoMin) return false;
  if (f.precoMax !== undefined && o.preco > f.precoMax) return false;
  for (const [minimo, disponivel] of [
    [f.quartosMin, o.quartos],
    [f.suitesMin, o.suites],
    [f.vagasMin, o.vagas],
    [f.areaMin, o.area],
  ]) {
    if (minimo !== undefined && minimo > 0 && (disponivel === undefined || disponivel < minimo)) return false;
  }
  if (f.aceitaFinanciamento && o.aceitaFinanciamento !== true) return false;
  if (f.mcmv && o.mcmv !== true) return false;
  if (f.caracteristicas?.some((c) => !o.caracteristicas?.some((v) => normalizar(v) === normalizar(c)))) return false;
  // Texto livre não possui equivalência verificável no contrato reduzido de fontes externas.
  if (f.texto?.trim()) return false;
  return true;
}
