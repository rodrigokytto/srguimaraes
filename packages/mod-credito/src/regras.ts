import { z } from "zod";
import { type Indicadores, OPERACOES, type Operacao } from "./calculos.ts";

/**
 * Regras de alçada declarativas (dados, não código): cada regra compara um indicador com um limite e,
 * quando dispara, gera alerta, exige dupla aprovação ou impede a aprovação. A configuração do tenant
 * substitui a lista padrão inteira; a avaliação é uma função pura.
 */
export const regraSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9_]{3,40}$/),
    descricao: z.string().trim().min(5).max(200),
    operacoes: z.array(z.enum(OPERACOES)).min(1).optional(),
    indicador: z.enum(["comprometimentoRenda", "ltv", "valorFinanciadoCentavos", "rendaSobreAluguel", "prazoMeses"]),
    operador: z.enum([">", ">=", "<", "<="]),
    valor: z.number().finite(),
    efeito: z.enum(["alerta", "alcada_dupla", "impede_aprovacao"]),
  })
  .strict();
export type Regra = z.infer<typeof regraSchema>;
export const regrasSchema = z.array(regraSchema).max(50);

export const REGRAS_PADRAO: Regra[] = [
  {
    id: "comprometimento_30",
    descricao: "Parcela + dívidas acima de 30% da renda composta (referência usual no SFH)",
    operacoes: ["financiamento_imobiliario", "venda_planta", "crediario_otica"],
    indicador: "comprometimentoRenda",
    operador: ">",
    valor: 0.3,
    efeito: "alcada_dupla",
  },
  {
    id: "comprometimento_50",
    descricao: "Parcela + dívidas acima de 50% da renda: não aprovar",
    indicador: "comprometimentoRenda",
    operador: ">",
    valor: 0.5,
    efeito: "impede_aprovacao",
  },
  {
    id: "ltv_80",
    descricao: "Financiamento acima de 80% do valor do imóvel",
    operacoes: ["financiamento_imobiliario", "venda_planta"],
    indicador: "ltv",
    operador: ">",
    valor: 0.8,
    efeito: "alcada_dupla",
  },
  {
    id: "valor_alto",
    descricao: "Valor financiado acima de R$ 500 mil",
    operacoes: ["financiamento_imobiliario", "venda_planta"],
    indicador: "valorFinanciadoCentavos",
    operador: ">",
    valor: 50_000_000,
    efeito: "alcada_dupla",
  },
  {
    id: "renda_3x_aluguel",
    descricao: "Renda menor que 3 vezes o aluguel com encargos",
    operacoes: ["locacao_fiador"],
    indicador: "rendaSobreAluguel",
    operador: "<",
    valor: 3,
    efeito: "alcada_dupla",
  },
  {
    id: "crediario_valor",
    descricao: "Crediário acima de R$ 3 mil",
    operacoes: ["crediario_otica"],
    indicador: "valorFinanciadoCentavos",
    operador: ">",
    valor: 300_000,
    efeito: "alcada_dupla",
  },
  {
    id: "crediario_prazo",
    descricao: "Crediário em mais de 12 parcelas",
    operacoes: ["crediario_otica"],
    indicador: "prazoMeses",
    operador: ">",
    valor: 12,
    efeito: "alerta",
  },
];

export interface ResultadoRegras {
  alcada: "simples" | "dupla";
  disparadas: { id: string; descricao: string; efeito: Regra["efeito"] }[];
  impedimentos: string[];
  /** Indicador necessário que não pôde ser calculado (ex.: sem renda): exige dupla aprovação. */
  semDados: string[];
}

const comparar = (a: number, op: Regra["operador"], b: number) =>
  op === ">" ? a > b : op === ">=" ? a >= b : op === "<" ? a < b : a <= b;

export function avaliarRegras(operacao: Operacao, ind: Indicadores, regras: Regra[]): ResultadoRegras {
  const disparadas: ResultadoRegras["disparadas"] = [];
  const semDados: string[] = [];
  for (const r of regras) {
    if (r.operacoes && !r.operacoes.includes(operacao)) continue;
    const valor = ind[r.indicador];
    if (valor === null) {
      semDados.push(r.indicador);
      continue;
    }
    if (comparar(valor, r.operador, r.valor)) disparadas.push({ id: r.id, descricao: r.descricao, efeito: r.efeito });
  }
  const impedimentos = disparadas.filter((d) => d.efeito === "impede_aprovacao").map((d) => d.descricao);
  const dupla = disparadas.some((d) => d.efeito === "alcada_dupla") || semDados.length > 0;
  return { alcada: dupla ? "dupla" : "simples", disparadas, impedimentos, semDados: [...new Set(semDados)] };
}
