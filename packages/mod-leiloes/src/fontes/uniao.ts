import type { DadosFonte } from "../importador.ts";
import { type Localidades, normalizarNome } from "../localidades.ts";
import type { DetalhesFonte, Modalidade, TipoBem } from "../tipos.ts";

/**
 * Imóveis da União à venda (SPU/MGI) em imoveis.economia.gov.br. O portal público usa uma API
 * REST sem login; não é documentada como API aberta, então a coleta tolera mudança e falha.
 * Só campos do imóvel são lidos: a resposta também tem dados do comprador de vendas antigas,
 * que nunca são copiados.
 */
export const BASE_UNIAO = "https://imoveis.economia.gov.br";
/** Salas do portal com imóvel efetivamente à venda (as demais são "em processo", sem preço). */
export const SALAS_A_VENDA = ["venda", "leilao", "concorrencia"] as const;
export const URL_LISTA_UNIAO = (sala: string, pagina: number) =>
  `${BASE_UNIAO}/api/public/imoveis?size=200&page=${pagina}&sala=${sala}`;
export const URL_IMOVEL_UNIAO = (id: number, item?: number | null) =>
  `${BASE_UNIAO}/api/public/imoveis/${id}${item ? `/${item}` : ""}`;
export const LINK_IMOVEL_UNIAO = (id: number, item?: number | null) =>
  `${BASE_UNIAO}/imovel/${id}${item ? `/${item}` : ""}`;

interface EnderecoUniao {
  estado?: string | null;
  cidade?: string | null;
  bairro?: string | null;
  logradouro?: string | null;
  numero?: string | null;
  complemento?: string | null;
  idMunicipio?: number | null;
}
export interface ItemListaUniao {
  id: number;
  idItemEdital?: number | null;
  valor?: number | null;
  sala?: { subtipo?: string | null } | null;
  endereco?: EnderecoUniao | null;
  tipoImovel?: { nome?: string | null } | null;
  dataSessao?: string | null;
  vendido?: boolean | null;
  isDesconto?: boolean | null;
  fotos?: { src?: string | null; capa?: boolean | null }[] | null;
}
type PaginaUniao = { content?: ItemListaUniao[]; totalPages?: number };

export interface ImovelUniao {
  id: number;
  descricao?: string | null;
  tipo?: { nome?: string | null } | null;
  endereco?: EnderecoUniao | null;
  avaliacao?: { valorEdital?: number | null; dataAvaliacao?: string | null } | null;
  valorItemEdital?: number | null;
  areaConstruida?: number | null;
  areaTerreno?: number | null;
  ocupacao?: unknown;
  pendenciaDocumental?: unknown;
  pendenciaJudicial?: unknown;
  pendenciaDebitos?: unknown;
  matricula?: string | null;
  cartorio?: string | null;
  edital?: {
    numero?: string | null;
    dtPublicacao?: string | null;
    dtCertame?: string | null;
    arquivoEdital?: string | null;
  } | null;
  estagioAlienacao?: { nomeMaquina?: string | null } | null;
  vendaDireta?: boolean | null;
  latitude?: string | number | null;
  longitude?: string | number | null;
  observacoes?: string | null;
}

export function tipoUniao(nome: string | null | undefined): TipoBem {
  const t = normalizarNome(nome ?? "").toLowerCase();
  if (/apartamento|unidade/.test(t)) return "apartamento";
  if (/casa|residen/.test(t)) return "casa";
  if (/terreno|lote|gleba urbana/.test(t)) return "terreno";
  if (/rural|fazenda|gleba|sitio|chacara/.test(t)) return "rural";
  if (/galpao|armazem|deposito/.test(t)) return "galpao";
  if (/sala|loja|predio|edificio|comercial|escritorio/.test(t)) return "comercial";
  return "outro";
}

export function modalidadeUniao(sala: string | null | undefined): Modalidade {
  if (sala === "venda") return "venda_direta";
  if (sala === "concorrencia") return "licitacao";
  if (sala === "leilao") return "leilao_publico";
  return "outra";
}

const texto = (v: unknown): string | null => {
  if (v === null || v === undefined || v === false || v === "") return null;
  if (typeof v === "string") return v;
  if (typeof v === "object" && v && "nome" in v) return String((v as { nome: unknown }).nome);
  return String(v);
};
const num = (v: unknown) => {
  const n = typeof v === "string" ? Number(v.replace(",", ".")) : typeof v === "number" ? v : Number.NaN;
  return Number.isFinite(n) && n !== 0 ? n : null;
};

/** Item da lista + detalhe (quando houver) → oportunidade normalizada e detalhes da fonte. */
export function normalizarUniao(
  item: ItemListaUniao,
  det: ImovelUniao | null,
  localidades: Localidades,
  agora: Date,
): (DadosFonte & { detalhes: DetalhesFonte }) | null {
  const e = det?.endereco ?? item.endereco ?? {};
  const preco = num(item.valor) ?? num(det?.valorItemEdital) ?? num(det?.avaliacao?.valorEdital);
  if (!preco || !e.estado || !e.cidade || item.vendido) return null;
  const avaliacao = num(det?.avaliacao?.valorEdital);
  const loc = localidades.achar(e.estado, e.cidade);
  const ocupacao = texto(det?.ocupacao);
  const pendencias = [
    ["Pendência documental", texto(det?.pendenciaDocumental)],
    ["Pendência judicial", texto(det?.pendenciaJudicial)],
    ["Débitos", texto(det?.pendenciaDebitos)],
  ].filter(([, v]) => v) as [string, string][];
  const foto = item.fotos?.find((f) => f.capa)?.src ?? item.fotos?.[0]?.src ?? null;
  const sessao = item.dataSessao ?? det?.edital?.dtCertame ?? null;
  const descricao = [
    det?.descricao,
    det?.observacoes,
    ...pendencias.map(([n, v]) => `${n}: ${v}`),
    ocupacao ? `Ocupação: ${ocupacao}` : null,
  ]
    .filter((x) => x && String(x).trim())
    .join(" ");
  return {
    ...loc,
    codigoIbge: loc.codigoIbge ?? e.idMunicipio ?? null,
    fonte: "uniao",
    codigoFonte: String(item.id),
    bairro: e.bairro ?? "",
    endereco: [e.logradouro, e.numero, e.complemento].filter(Boolean).join(", "),
    tipo: tipoUniao(det?.tipo?.nome ?? item.tipoImovel?.nome),
    descricao,
    preco,
    avaliacao,
    descontoPct: avaliacao && avaliacao > preco ? Math.round((1 - preco / avaliacao) * 1000) / 10 : 0,
    aceitaFinanciamento: false,
    aceitaFgts: false,
    modalidade: modalidadeUniao(item.sala?.subtipo),
    areaPrivativa: num(det?.areaConstruida),
    areaTerreno: num(det?.areaTerreno),
    quartos: null,
    vagas: null,
    ocupado: ocupacao ? !/desocupad|livre|vago/i.test(ocupacao) : null,
    link: LINK_IMOVEL_UNIAO(item.id, item.idItemEdital),
    dataLeilao: sessao ? new Date(`${sessao.slice(0, 19)}-03:00`) : null,
    detalhes: {
      consultadoEm: agora,
      matriculas: det?.matricula ? [det.matricula] : [],
      comarca: null,
      oficio: det?.cartorio ?? null,
      inscricaoImobiliaria: null,
      aceitaFgts: false,
      financiamento: "Pagamento conforme o edital da União (em geral à vista ou parcelado direto com a União).",
      despesasCondominio: null,
      despesasTributos: null,
      edital: det?.edital?.numero ?? null,
      editalPublicadoEm: det?.edital?.dtPublicacao ?? null,
      leiloeiro: null,
      primeiroLeilao: sessao ? new Date(`${sessao.slice(0, 19)}-03:00`) : null,
      segundoLeilao: null,
      precoSegundoLeilao: null,
      linkMatricula: null,
      linkEdital: det?.edital?.arquivoEdital ? `${BASE_UNIAO}/api${det.edital.arquivoEdital}` : null,
      foto: foto ? `${BASE_UNIAO}/api${foto}` : null,
      latitude: num(det?.latitude),
      longitude: num(det?.longitude),
      observacoes: pendencias.map(([n, v]) => `${n}: ${v}`),
    },
  };
}

/** Coleta as salas à venda (com detalhe de cada imóvel: são poucas dezenas). */
export async function coletarUniao(
  baixarJson: (url: string) => Promise<unknown>,
  localidades: Localidades,
  agora: Date,
) {
  const erros: string[] = [];
  const dados: (DadosFonte & { detalhes: DetalhesFonte })[] = [];
  let listaFalhou = false;
  for (const sala of SALAS_A_VENDA) {
    for (let pagina = 0; pagina < 20; pagina++) {
      let r: PaginaUniao | null = null;
      try {
        r = (await baixarJson(URL_LISTA_UNIAO(sala, pagina))) as PaginaUniao | null;
      } catch (e) {
        erros.push(`${sala}: ${(e as Error).message}`);
        listaFalhou = true;
        break;
      }
      for (const item of r?.content ?? []) {
        let det: ImovelUniao | null = null;
        try {
          det = (await baixarJson(URL_IMOVEL_UNIAO(item.id, item.idItemEdital))) as ImovelUniao;
        } catch (e) {
          erros.push(`imóvel ${item.id}: ${(e as Error).message}`);
        }
        const o = normalizarUniao(item, det, localidades, agora);
        if (o) dados.push(o);
      }
      if (!r?.content?.length || pagina + 1 >= (r.totalPages ?? 1)) break;
    }
  }
  // Se alguma lista falhou, não dá para saber o que saiu de venda: concilia sem encerrar ninguém.
  return { dados, erros, completa: !listaFalhou };
}
