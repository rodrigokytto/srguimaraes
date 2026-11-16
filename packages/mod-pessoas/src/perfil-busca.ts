import { z } from "zod";
import { conferirTextoLivre } from "./apoio-venda.ts";

/**
 * Perfil de busca: o que o cliente procura, dito por ele ao atendimento. Cada gravação é uma versão nova
 * (quem, quando, o quê); o titular pode pedir para apagar todas. Só critérios do imóvel e do pagamento:
 * renda, documento e contato ficam fora daqui (a renda só na mesa de crédito, com consentimento próprio).
 */

export const TIPOS_IMOVEL_BUSCA = [
  "casa",
  "casa_condominio",
  "sobrado",
  "apartamento",
  "kitnet",
  "terreno",
  "chacara",
  "sitio",
  "fazenda",
  "sala_comercial",
  "barracao",
  "predio_comercial",
  "outro",
] as const;

export const PAGAMENTOS = {
  a_vista: "À vista",
  financiamento: "Financiamento bancário",
  fgts: "FGTS",
  consorcio: "Consórcio",
  permuta: "Permuta",
  mcmv: "Minha Casa Minha Vida",
} as const;

export const PRAZOS = {
  ate_3_meses: "Até 3 meses",
  ate_6_meses: "Até 6 meses",
  ate_12_meses: "Até 12 meses",
  sem_pressa: "Sem pressa",
} as const;

const texto = (max: number) => z.string().trim().min(2).max(max);

export const criteriosBusca = z
  .object({
    finalidade: z.enum(["venda", "aluguel"]),
    tipos: z.array(z.enum(TIPOS_IMOVEL_BUSCA)).max(6).default([]),
    cidade: texto(80).optional(),
    bairros: z.array(texto(80)).max(3).default([]),
    precoMin: z.number().int().min(0).max(100_000_000).optional(),
    precoMax: z.number().int().min(0).max(100_000_000).optional(),
    quartosMin: z.number().int().min(0).max(20).optional(),
    suitesMin: z.number().int().min(0).max(20).optional(),
    vagasMin: z.number().int().min(0).max(20).optional(),
    areaMin: z.number().int().min(0).max(1_000_000).optional(),
    caracteristicas: z.array(texto(60)).max(10).default([]),
    pagamento: z
      .array(z.enum(Object.keys(PAGAMENTOS) as [keyof typeof PAGAMENTOS]))
      .max(6)
      .default([]),
    prazo: z.enum(Object.keys(PRAZOS) as [keyof typeof PRAZOS]).optional(),
    /** Motivo da mudança ou observação dita pelo cliente: mesmas travas das preferências. */
    observacao: z.string().trim().max(280).optional(),
  })
  .refine((c) => c.precoMin === undefined || c.precoMax === undefined || c.precoMin <= c.precoMax, {
    message: "O valor mínimo não pode passar do máximo.",
  });
export type CriteriosBusca = z.infer<typeof criteriosBusca>;

/** Valida e limpa: observação passa pelas travas de dado sensível, documento e contato. */
export function validarCriterios(entrada: unknown): CriteriosBusca {
  const c = criteriosBusca.parse(entrada);
  const observacao = c.observacao?.trim();
  for (const t of [observacao ?? "", ...c.caracteristicas, ...c.bairros, c.cidade ?? ""]) if (t) conferirTextoLivre(t);
  return { ...c, observacao: observacao || undefined };
}

/** O que mais ajuda a vender, em ordem: cada item vale um peso na completude. */
const PERGUNTAS: { campo: string; peso: number; pergunta: string; tem: (c: CriteriosBusca) => boolean }[] = [
  {
    campo: "tipos",
    peso: 15,
    pergunta: "Que tipo de imóvel procura (casa, apartamento, terreno…)?",
    tem: (c) => c.tipos.length > 0,
  },
  {
    campo: "preco",
    peso: 20,
    pergunta: "Até quanto pretende investir (ou pagar de aluguel)?",
    tem: (c) => c.precoMax !== undefined,
  },
  {
    campo: "bairros",
    peso: 15,
    pergunta: "Em quais bairros gostaria de morar (até 3)?",
    tem: (c) => c.bairros.length > 0,
  },
  {
    campo: "quartos",
    peso: 10,
    pergunta: "Quantos quartos precisa, no mínimo?",
    tem: (c) => c.quartosMin !== undefined,
  },
  {
    campo: "pagamento",
    peso: 15,
    pergunta: "Como pretende pagar (financiamento, FGTS, à vista…)?",
    tem: (c) => c.pagamento.length > 0,
  },
  { campo: "prazo", peso: 10, pergunta: "Para quando precisa do imóvel?", tem: (c) => c.prazo !== undefined },
  { campo: "vagas", peso: 5, pergunta: "Quantas vagas de garagem?", tem: (c) => c.vagasMin !== undefined },
  {
    campo: "caracteristicas",
    peso: 5,
    pergunta: "O que não pode faltar (quintal, piscina, área gourmet…)?",
    tem: (c) => c.caracteristicas.length > 0,
  },
  { campo: "cidade", peso: 5, pergunta: "Em qual cidade?", tem: (c) => !!c.cidade },
];

export function completude(c: CriteriosBusca | null) {
  if (!c) return { percentual: 0, perguntas: PERGUNTAS.slice(0, 5).map((p) => p.pergunta) };
  const total = PERGUNTAS.reduce((s, p) => s + p.peso, 0);
  const feito = PERGUNTAS.filter((p) => p.tem(c)).reduce((s, p) => s + p.peso, 0);
  return {
    percentual: Math.round((feito / total) * 100),
    perguntas: PERGUNTAS.filter((p) => !p.tem(c))
      .slice(0, 5)
      .map((p) => p.pergunta),
  };
}

/** Critérios no formato da aderência da imobiliária (financiamento e MCMV vêm da forma de pagamento). */
export function paraAderencia(c: CriteriosBusca) {
  return {
    finalidade: c.finalidade,
    tipos: c.tipos.length ? [...c.tipos] : undefined,
    cidade: c.cidade,
    bairros: c.bairros.length ? c.bairros : undefined,
    precoMin: c.precoMin,
    precoMax: c.precoMax,
    quartosMin: c.quartosMin,
    suitesMin: c.suitesMin,
    vagasMin: c.vagasMin,
    areaMin: c.areaMin,
    aceitaFinanciamento: c.pagamento.includes("financiamento") || undefined,
    mcmv: c.pagamento.includes("mcmv") || undefined,
    caracteristicas: c.caracteristicas.length ? c.caracteristicas : undefined,
  };
}
export type CriteriosAderenciaPessoas = Partial<ReturnType<typeof paraAderencia>>;

/** Imóvel do acervo comparado ao perfil (vem da imobiliária pelo `acervo` injetado na API). */
export interface ImovelCompativel {
  imovelId: string;
  codigo: string;
  titulo: string;
  tipo: string;
  bairro: string;
  cidade: string;
  preco: number | null;
  quartos: number;
  area: number | null;
  foto: string | null;
  url: string;
  pontos: number;
  atende: string[];
  atencao: string[];
  publicadoEm: string | null;
}

/** Acesso ao acervo publicado, injetado pela API (o módulo de pessoas não lê tabelas da imobiliária). */
export interface AcervoParaPessoas {
  compativeis(tenantId: string, criterios: CriteriosAderenciaPessoas, limite: number): Promise<ImovelCompativel[]>;
  /** Imóveis publicados nos últimos dias, avaliados contra vários perfis de uma vez. */
  novosParaPerfis(
    tenantId: string,
    dias: number,
    perfis: { pessoaId: string; criterios: CriteriosAderenciaPessoas }[],
    minimo: number,
  ): Promise<
    {
      imovel: Omit<ImovelCompativel, "pontos" | "atende" | "atencao">;
      clientes: { pessoaId: string; pontos: number }[];
    }[]
  >;
}
