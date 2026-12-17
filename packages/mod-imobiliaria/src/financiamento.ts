import { z } from "zod";

export const entradaSimulacao = z.object({
  valorImovel: z.number().positive().max(10000000000),
  entrada: z.number().nonnegative().max(10000000000),
  prazoMeses: z.number().int().min(12).max(420),
  /** Taxa efetiva anual em %, ex.: 11.5 */
  taxaAnual: z.number().min(0).max(40),
  sistema: z.enum(["sac", "price"]).default("sac"),
  rendaMensal: z.number().positive().max(1000000000).optional(),
});
export type EntradaSimulacao = z.input<typeof entradaSimulacao>;

export interface ResultadoSimulacao {
  sistema: "sac" | "price";
  valorFinanciado: number;
  percentualFinanciado: number;
  taxaMensal: number;
  primeiraParcela: number;
  ultimaParcela: number;
  totalPago: number;
  totalJuros: number;
  /** Renda mínima para a primeira parcela caber em 30% da renda (regra usual dos bancos). */
  rendaMinima: number;
  comprometimentoRenda: number | null;
  /** Saldo devedor ao fim de cada ano, para o gráfico. */
  saldoPorAno: { ano: number; saldo: number; parcela: number }[];
  avisos: string[];
}

const arred = (v: number) => Math.round(v * 100) / 100;

/**
 * Simulação simplificada de financiamento imobiliário (SAC ou Price).
 * Não inclui seguros (MIP/DFI), taxa de administração nem correção pela TR:
 * o resultado é uma estimativa e o valor final é sempre o do banco.
 */
export function simularFinanciamento(entrada: EntradaSimulacao): ResultadoSimulacao {
  const e = entradaSimulacao.parse(entrada);
  const avisos: string[] = [];
  const financiado = e.valorImovel - e.entrada;
  if (financiado <= 0) throw new Error("A entrada cobre o valor do imóvel: não há o que financiar.");
  const pctFinanciado = financiado / e.valorImovel;
  if (pctFinanciado > 0.8)
    avisos.push("A maioria dos bancos financia até 80% do valor do imóvel; considere uma entrada maior.");

  const i = (1 + e.taxaAnual / 100) ** (1 / 12) - 1;
  const n = e.prazoMeses;
  let saldo = financiado;
  let totalPago = 0;
  let primeira = 0;
  let ultima = 0;
  const saldoPorAno: ResultadoSimulacao["saldoPorAno"] = [];
  const pmtPrice = i === 0 ? financiado / n : (financiado * i) / (1 - (1 + i) ** -n);
  const amortSac = financiado / n;

  for (let mes = 1; mes <= n; mes++) {
    const juros = saldo * i;
    const parcela = e.sistema === "sac" ? amortSac + juros : pmtPrice;
    const amortizacao = parcela - juros;
    saldo = Math.max(0, saldo - amortizacao);
    totalPago += parcela;
    if (mes === 1) primeira = parcela;
    if (mes === n) ultima = parcela;
    if (mes % 12 === 0 || mes === n)
      saldoPorAno.push({ ano: Math.ceil(mes / 12), saldo: arred(saldo), parcela: arred(parcela) });
  }

  const rendaMinima = primeira / 0.3;
  const comprometimento = e.rendaMensal ? primeira / e.rendaMensal : null;
  if (comprometimento !== null && comprometimento > 0.3) {
    avisos.push("A primeira parcela passa de 30% da renda informada; os bancos costumam recusar ou pedir prazo maior.");
  }
  return {
    sistema: e.sistema,
    valorFinanciado: arred(financiado),
    percentualFinanciado: arred(pctFinanciado * 100),
    taxaMensal: Math.round(i * 1e6) / 1e4,
    primeiraParcela: arred(primeira),
    ultimaParcela: arred(ultima),
    totalPago: arred(totalPago),
    totalJuros: arred(totalPago - financiado),
    rendaMinima: arred(rendaMinima),
    comprometimentoRenda: comprometimento === null ? null : arred(comprometimento * 100),
    saldoPorAno,
    avisos,
  };
}

export const TABELA_BANCOS_MERCADO = [
  {
    codigo: "caixa",
    nome: "Caixa Econômica Federal",
    nomeCurto: "Caixa",
    canal: "Correspondente Caixa Aqui Digital / SIOPI",
    taxaAnual: 9.99,
    quotaMaxSac: 0.8,
    quotaMaxPrice: 0.7,
    prazoMaxMeses: 420,
    diferencial: "Menor custo no SBPE e Minha Casa Minha Vida.",
    selo: "Menor Custo Efetivo",
    cor: "#0066B3",
  },
  {
    codigo: "itau",
    nome: "Banco Itaú",
    nomeCurto: "Itaú",
    canal: "Itaú Parceiros API / Portal Imob",
    taxaAnual: 10.29,
    quotaMaxSac: 0.82,
    quotaMaxPrice: 0.8,
    prazoMaxMeses: 360,
    diferencial: "Aprovação mais rápida com IA (retorno em 1 hora).",
    selo: "Aprovação Mais Rápida",
    cor: "#EC7000",
  },
  {
    codigo: "bradesco",
    nome: "Banco Bradesco",
    nomeCurto: "Bradesco",
    canal: "Canal Corretor Bradesco",
    taxaAnual: 10.49,
    quotaMaxSac: 0.8,
    quotaMaxPrice: 0.8,
    prazoMaxMeses: 360,
    diferencial: "Flexibilidade na composição de renda com terceiros.",
    selo: "Composição Flexível",
    cor: "#CC092F",
  },
  {
    codigo: "santander",
    nome: "Banco Santander",
    nomeCurto: "Santander",
    canal: "Proposta Fácil Santander Imobiliário",
    taxaAnual: 10.89,
    quotaMaxSac: 0.8,
    quotaMaxPrice: 0.8,
    prazoMaxMeses: 420,
    diferencial: "Financia despesas de ITBI e cartório embutidas.",
    selo: "Financia ITBI/Cartório",
    cor: "#EC0000",
  },
  {
    codigo: "bb",
    nome: "Banco do Brasil",
    nomeCurto: "Banco do Brasil",
    canal: "BB Financiamento Imobiliário",
    taxaAnual: 10.19,
    quotaMaxSac: 0.8,
    quotaMaxPrice: 0.75,
    prazoMaxMeses: 420,
    diferencial: "Até 6 meses de carência para pagar a 1ª parcela.",
    selo: "Até 6 Meses de Carência",
    cor: "#F8D117",
  },
  {
    codigo: "inter",
    nome: "Banco Inter",
    nomeCurto: "Banco Inter",
    canal: "Inter Crédito Imobiliário Digital",
    taxaAnual: 11.2,
    quotaMaxSac: 0.75,
    quotaMaxPrice: 0.75,
    prazoMaxMeses: 360,
    diferencial: "Processo 100% digital pelo celular sem visita à agência.",
    selo: "100% Digital via App",
    cor: "#FF7A00",
  },
  {
    codigo: "finaya",
    nome: "Finaya Tech Hub",
    nomeCurto: "Finaya Hub",
    canal: "FinWay & FinSignature Multi-Provider",
    taxaAnual: 9.85,
    quotaMaxSac: 0.85,
    quotaMaxPrice: 0.8,
    prazoMaxMeses: 420,
    diferencial: "Leilão reverso multi-bancos pela menor taxa do mercado.",
    selo: "Leilão Multi-Bancos",
    cor: "#0A2540",
  },
] as const;

export const entradaSimulacaoMultiBancos = z.object({
  valorImovel: z.number().positive().max(10000000000),
  entrada: z.number().nonnegative().max(10000000000),
  prazoMeses: z.number().int().min(12).max(420),
  sistema: z.enum(["sac", "price"]).default("sac"),
  rendaMensal: z.number().positive().max(1000000000).optional(),
  usoFgts: z.number().nonnegative().optional(),
});

export type EntradaSimulacaoMultiBancos = z.infer<typeof entradaSimulacaoMultiBancos>;

export interface BancoSimulado {
  codigo: string;
  nome: string;
  nomeCurto: string;
  canal: string;
  taxaAnual: number;
  taxaMensal: number;
  cetAnualEstimado: number;
  valorFinanciado: number;
  percentualFinanciado: number;
  primeiraParcela: number;
  ultimaParcela: number;
  totalPago: number;
  totalJuros: number;
  rendaMinima: number;
  comprometimentoRenda: number | null;
  diferencial: string;
  selo: string;
  cor: string;
  whatsappLink: string;
}

export interface ResultadoSimulacaoMultiBancos {
  valorImovel: number;
  entradaTotal: number;
  financiadoBase: number;
  sistema: "sac" | "price";
  prazoMeses: number;
  rendaMensal: number | null;
  bancos: BancoSimulado[];
  melhorTaxa: string;
  melhorParcela: string;
}

export function simularMultiBancos(
  entrada: EntradaSimulacaoMultiBancos,
  telefoneWhatsApp = "5565999990000",
  _codigoImovel = "",
): ResultadoSimulacaoMultiBancos {
  const e = entradaSimulacaoMultiBancos.parse(entrada);
  const fgts = e.usoFgts ?? 0;
  const entradaTotal = e.entrada + fgts;
  const financiado = e.valorImovel - entradaTotal;
  if (financiado <= 0) throw new Error("A entrada e o FGTS cobrem o valor do imóvel: não há saldo a financiar.");

  const bancos: BancoSimulado[] = TABELA_BANCOS_MERCADO.map((b) => {
    const prazo = Math.min(e.prazoMeses, b.prazoMaxMeses);
    const quota = e.sistema === "sac" ? b.quotaMaxSac : b.quotaMaxPrice;
    const vFin = Math.min(financiado, e.valorImovel * quota);
    const i = (1 + b.taxaAnual / 100) ** (1 / 12) - 1;
    const n = prazo;

    const amortSac = vFin / n;
    const pmtPrice = i === 0 ? vFin / n : (vFin * i) / (1 - (1 + i) ** -n);

    const seguroMip = vFin * 0.00028;
    const seguroDfi = e.valorImovel * 0.00005;
    const tarifaAdm = 25.0;

    const primeiraBase = e.sistema === "sac" ? amortSac + vFin * i : pmtPrice;
    const primeira = arred(primeiraBase + seguroMip + seguroDfi + tarifaAdm);

    const jurosUltima = e.sistema === "sac" ? amortSac * i : pmtPrice - amortSac;
    const ultimaBase = e.sistema === "sac" ? amortSac + jurosUltima : pmtPrice;
    const ultima = arred(ultimaBase + seguroMip * 0.1 + seguroDfi + tarifaAdm);

    let totalPago = 0;
    let s = vFin;
    for (let m = 1; m <= n; m++) {
      const j = s * i;
      const parc = e.sistema === "sac" ? amortSac + j : pmtPrice;
      const amort = parc - j;
      s = Math.max(0, s - amort);
      totalPago += parc + seguroMip * (s / vFin) + seguroDfi + tarifaAdm;
    }

    const rendaMinima = arred(primeira / 0.3);
    const comprometimento = e.rendaMensal ? arred((primeira / e.rendaMensal) * 100) : null;
    const cetAnual = arred(b.taxaAnual + 0.85);

    const msg = encodeURIComponent(
      `Olá! Simulei um financiamento para o ${b.nomeCurto} na Guimarães Imóveis:
` +
        `• Imóvel: R$ ${e.valorImovel.toLocaleString("pt-BR")}
` +
        `• Financiado: R$ ${vFin.toLocaleString("pt-BR")}
` +
        `• 1ª Parcela: R$ ${primeira.toLocaleString("pt-BR")} (${e.sistema.toUpperCase()} em ${n} meses)
` +
        `• Taxa: ${b.taxaAnual}% a.a.

` +
        `Quero enviar minha proposta via mensageria bancária integrada!`,
    );

    return {
      codigo: b.codigo,
      nome: b.nome,
      nomeCurto: b.nomeCurto,
      canal: b.canal,
      taxaAnual: b.taxaAnual,
      taxaMensal: arred(i * 100),
      cetAnualEstimado: cetAnual,
      valorFinanciado: arred(vFin),
      percentualFinanciado: arred((vFin / e.valorImovel) * 100),
      primeiraParcela: primeira,
      ultimaParcela: ultima,
      totalPago: arred(totalPago),
      totalJuros: arred(totalPago - vFin),
      rendaMinima,
      comprometimentoRenda: comprometimento,
      diferencial: b.diferencial,
      selo: b.selo,
      cor: b.cor,
      whatsappLink: `https://wa.me/${telefoneWhatsApp}?text=${msg}`,
    };
  });

  const porTaxa = [...bancos].sort((a, b) => a.taxaAnual - b.taxaAnual);
  const porParcela = [...bancos].sort((a, b) => a.primeiraParcela - b.primeiraParcela);

  return {
    valorImovel: e.valorImovel,
    entradaTotal,
    financiadoBase: financiado,
    sistema: e.sistema,
    prazoMeses: e.prazoMeses,
    rendaMensal: e.rendaMensal ?? null,
    bancos,
    melhorTaxa: porTaxa[0]?.codigo ?? "caixa",
    melhorParcela: porParcela[0]?.codigo ?? "caixa",
  };
}
