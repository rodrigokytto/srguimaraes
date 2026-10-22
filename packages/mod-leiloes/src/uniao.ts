import type { DadosFonte } from "./importador.ts";
import type { Localidades } from "./localidades.ts";
import type { Modalidade, TipoBem } from "./tipos.ts";

/**
 * Imóveis da União à venda (SPU), pelo portal oficial imoveis.vendasgov.serpro.gov.br.
 * A página pública consome uma API JSON paginada (/api/public/imoveis?sala=...), sem login.
 * Salas lidas: venda direta, leilão e licitação/concorrência. Itens vendidos ficam de fora.
 */
export const BASE_UNIAO = "https://imoveis.vendasgov.serpro.gov.br";
export const SALAS_UNIAO = ["venda", "leilao", "concorrencia"] as const;
export type SalaUniao = (typeof SALAS_UNIAO)[number];
export const URL_UNIAO = (sala: SalaUniao, pagina: number, tamanho = 100) =>
  `${BASE_UNIAO}/api/public/imoveis?size=${tamanho}&page=${pagina}&sort=dataAtualizacao,desc&sala=${sala}`;

export interface ImovelUniao {
  id: number;
  idItemEdital?: number | null;
  valor: number | null;
  sala?: { subtipo?: string; titulo?: string } | null;
  endereco?: {
    estado?: string;
    cidade?: string;
    bairro?: string | null;
    cep?: string | null;
    completo?: string | null;
    idMunicipio?: number | null;
  } | null;
  tipoImovel?: { nome?: string } | null;
  orgao?: { sigla?: string; nome?: string } | null;
  dataSessao?: string | null;
  vendido?: boolean | null;
  situacao?: string | null;
  preferencia?: boolean | null;
  isDesconto?: boolean | null;
}

export interface PaginaUniao {
  content?: ImovelUniao[];
  totalPages?: number;
  number?: number;
}

/** A API devolve 204 sem corpo quando a sala está vazia. */
export function lerPaginaUniao(bruto: string): PaginaUniao {
  if (!bruto.trim()) return { content: [], totalPages: 0, number: 0 };
  return JSON.parse(bruto) as PaginaUniao;
}

export function tipoUniao(nome: string | undefined): TipoBem {
  const t = (nome ?? "").toLowerCase();
  if (/apart/.test(t)) return "apartamento";
  if (/casa|resid/.test(t)) return "casa";
  if (/terreno|lote/.test(t)) return "terreno";
  if (/rural|gleba|fazenda|s[ií]tio|ch[aá]cara/.test(t)) return "rural";
  if (/galp|armaz|dep[oó]sito/.test(t)) return "galpao";
  if (/sala|loja|comercial|pr[eé]dio|edif/.test(t)) return "comercial";
  return "outro";
}

export function modalidadeUniao(sala: string | undefined): Modalidade {
  if (sala === "venda") return "venda_direta";
  if (sala === "leilao") return "leilao_publico";
  if (sala === "concorrencia") return "licitacao";
  return "outra";
}

/** "2026-11-04T10:00:00" (hora de Brasília, sem fuso) → Date. */
function dataSessao(s: string | null | undefined): Date | null {
  if (!s) return null;
  const d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : `${s}-03:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function normalizarImovelUniao(i: ImovelUniao, localidades: Localidades): DadosFonte | null {
  const e = i.endereco ?? {};
  if (!i.valor || !e.estado || !e.cidade || i.vendido || i.situacao === "VENDIDO") return null;
  const loc = localidades.achar(e.estado, e.cidade);
  const tipo = tipoUniao(i.tipoImovel?.nome);
  const orgao = i.orgao?.sigla ?? "SPU";
  return {
    ...loc,
    fonte: "uniao",
    codigoFonte: String(i.id),
    bairro: e.bairro ?? "",
    endereco: (e.completo ?? "").replace(/\s+/g, " ").trim(),
    tipo,
    descricao: `${i.tipoImovel?.nome ?? "Imóvel"} da União (${orgao}) — ${i.sala?.titulo ?? "venda"}${
      i.preferencia ? "; há direito de preferência de ocupante" : ""
    }`,
    preco: i.valor,
    // A SPU publica o valor mínimo (já avaliado); não informa separadamente a avaliação.
    avaliacao: null,
    descontoPct: null,
    aceitaFinanciamento: null,
    aceitaFgts: null,
    modalidade: modalidadeUniao(i.sala?.subtipo),
    areaPrivativa: null,
    areaTerreno: null,
    quartos: null,
    vagas: null,
    ocupado: i.preferencia ? true : null,
    link: `${BASE_UNIAO}/imovel/${i.id}${i.idItemEdital ? `/${i.idItemEdital}` : ""}`,
    dataLeilao: dataSessao(i.dataSessao),
  };
}

/** Baixa todas as páginas das salas e devolve as oportunidades normalizadas. */
export async function lerImoveisUniao(
  baixarTexto: (url: string) => Promise<string>,
  localidades: Localidades,
  opcoes: { maxPaginas?: number } = {},
): Promise<{ dados: DadosFonte[]; erros: string[] }> {
  const dados: DadosFonte[] = [];
  const erros: string[] = [];
  for (const sala of SALAS_UNIAO) {
    for (let p = 0; p < (opcoes.maxPaginas ?? 50); p++) {
      let pagina: PaginaUniao;
      try {
        pagina = lerPaginaUniao(await baixarTexto(URL_UNIAO(sala, p)));
      } catch (e) {
        erros.push(`${sala} página ${p + 1}: ${(e as Error).message}`);
        break;
      }
      for (const i of pagina.content ?? []) {
        const d = normalizarImovelUniao(i, localidades);
        if (d) dados.push(d);
      }
      if (p + 1 >= (pagina.totalPages ?? 0)) break;
    }
  }
  return { dados, erros };
}
