/**
 * Custos de quem compra um imóvel em Mato Grosso, só com regras públicas e citadas.
 * São estimativas para comparar imóveis no balcão: não substituem a guia do município, o orçamento do cartório
 * nem a proposta do banco.
 */

const arred = (v: number) => Math.round(v * 100) / 100;
const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();

/** Regras com origem e vigência num lugar só, para revisar quando a lei ou a tabela mudar. */
export const REFERENCIAS_CUSTO = {
  itbiTangara: {
    geralPct: 2,
    sfhFinanciadoPct: 1,
    fonte:
      "Tangará da Serra, Lei Complementar 22/1996 (Código Tributário consolidado em 03/05/2023), art. 37: 2% nas transmissões onerosas; no SFH, 1% sobre o valor financiado e 2% sobre o restante.",
    url: "https://tangaradaserra.mt.gov.br/wp-content/uploads/2024/03/Lei-complementar-22-1996-Tangara-da-serra-MT-consolidada-03-05-2023-1.pdf",
  },
  itbiPadrao: {
    geralPct: 2,
    fonte:
      "Alíquota de referência de 2% (a mais comum nos municípios de MT). Lei deste município não conferida: confirme na prefeitura antes de usar.",
  },
  iptuTangara: {
    fonte:
      "Tangará da Serra, LC 22/1996, art. 14: predial residencial 0,3% (até 60 m²), 0,4% (60 a 100 m²) e 0,5% (acima de 100 m²) sobre o valor venal da Planta Genérica de Valores.",
  },
  emolumentosMt: {
    vigencia: "2026",
    escritura: { base: 300.65, ateValor: 5_353.45, fracao: 1_338.53, acrescimo: 29.5, teto: 6_948.45 },
    registro: { base: 115.65, ateValor: 2_676.76, fracao: 1_338.53, acrescimo: 29.5, teto: 6_948.45 },
    fonte:
      "Tabela de emolumentos de MT 2026 (Provimento TJMT/CGJ nº 80/2025): escritura com valor declarado, Tabela A item 07; registro com valor declarado, Tabela C item 27. Sem selos, ISS e certidões.",
    url: "https://corregedoria-mc.tjmt.jus.br/corregedoria-arquivos-prod/cms/Provimento_n_80_2025_CGJ_d1327879e7.pdf",
  },
  financiamento: {
    percentualFinanciado: 80,
    meses: 360,
    fonte:
      "Banco Central, SGS 20772: taxa média de juros do financiamento imobiliário de pessoa física com taxas de mercado. Simulação Price com 80% financiado em 360 meses, sem seguros, tarifas e TR.",
  },
  reposicao: {
    fonte:
      "IBGE/SINAPI, tabela 2296: custo médio do m² da construção em MT (sem terreno, projetos, BDI e acabamento acima do padrão).",
  },
} as const;

const ehTangara = (cidade: string) => normalizar(cidade) === "tangara da serra";

export function itbi(p: { valor: number; cidade: string; financiadoSfh?: number }) {
  if (ehTangara(p.cidade)) {
    const r = REFERENCIAS_CUSTO.itbiTangara;
    const financiado = Math.min(Math.max(p.financiadoSfh ?? 0, 0), p.valor);
    const valor = (financiado * r.sfhFinanciadoPct + (p.valor - financiado) * r.geralPct) / 100;
    return {
      valor: arred(valor),
      aliquotaPct: financiado ? arred((valor / p.valor) * 100) : r.geralPct,
      confirmado: true,
      fonte: r.fonte,
      url: r.url as string | null,
    };
  }
  const r = REFERENCIAS_CUSTO.itbiPadrao;
  return {
    valor: arred((p.valor * r.geralPct) / 100),
    aliquotaPct: r.geralPct,
    confirmado: false,
    fonte: r.fonte,
    url: null as string | null,
  };
}

function emolumento(
  valor: number,
  t: { base: number; ateValor: number; fracao: number; acrescimo: number; teto: number },
) {
  if (valor <= t.ateValor) return t.base;
  const fracoes = Math.ceil((valor - t.ateValor) / t.fracao - 1e-9);
  return arred(Math.min(t.base + fracoes * t.acrescimo, t.teto));
}
export const emolumentoEscritura = (valor: number) => emolumento(valor, REFERENCIAS_CUSTO.emolumentosMt.escritura);
export const emolumentoRegistro = (valor: number) => emolumento(valor, REFERENCIAS_CUSTO.emolumentosMt.registro);

/** Parcela fixa (Price) com a taxa anual convertida na mensal equivalente. */
export function parcelaPrice(principal: number, taxaAa: number, meses: number) {
  if (principal <= 0 || meses <= 0) return 0;
  const i = (1 + taxaAa / 100) ** (1 / 12) - 1;
  if (i === 0) return arred(principal / meses);
  return arred((principal * i) / (1 - (1 + i) ** -meses));
}

export interface ItemCusto {
  id: "itbi" | "escritura" | "registro";
  nome: string;
  valor: number;
  fonte: string;
  url: string | null;
  confirmado: boolean;
}
export function custosAquisicao(p: { preco: number; cidade: string; financiadoSfh?: number }) {
  const imposto = itbi({ valor: p.preco, cidade: p.cidade, financiadoSfh: p.financiadoSfh });
  const e = REFERENCIAS_CUSTO.emolumentosMt;
  const itens: ItemCusto[] = [
    {
      id: "itbi",
      nome: `ITBI (${String(imposto.aliquotaPct).replace(".", ",")}%)`,
      valor: imposto.valor,
      fonte: imposto.fonte,
      url: imposto.url,
      confirmado: imposto.confirmado,
    },
    {
      id: "escritura",
      nome: "Escritura pública (emolumentos)",
      valor: emolumentoEscritura(p.preco),
      fonte: e.fonte,
      url: e.url,
      confirmado: true,
    },
    {
      id: "registro",
      nome: "Registro na matrícula (emolumentos)",
      valor: emolumentoRegistro(p.preco),
      fonte: e.fonte,
      url: e.url,
      confirmado: true,
    },
  ];
  const total = arred(itens.reduce((s, i) => s + i.valor, 0));
  return { itens, total, percentualDoPreco: arred((total / p.preco) * 100) };
}

export function custoMensal(p: {
  preco: number;
  taxaAa: number | null;
  condominioMensal: number | null | undefined;
  iptuAnual: number | null | undefined;
}) {
  const f = REFERENCIAS_CUSTO.financiamento;
  const avisos: string[] = [];
  const parcela = p.taxaAa === null ? null : parcelaPrice((p.preco * f.percentualFinanciado) / 100, p.taxaAa, f.meses);
  if (parcela === null) avisos.push("Taxa do Banco Central indisponível: parcela não estimada.");
  const condominio = p.condominioMensal ?? null;
  const iptu = p.iptuAnual ? arred(p.iptuAnual / 12) : null;
  if (iptu === null) avisos.push("IPTU não informado no anúncio.");
  if (condominio === null) avisos.push("Condomínio não informado (pode não existir).");
  const total = arred((parcela ?? 0) + (condominio ?? 0) + (iptu ?? 0));
  return { parcela, condominio, iptu, total, avisos, fonteFinanciamento: f.fonte };
}

export function custoReposicao(p: {
  area: number | null;
  baseArea: "construida" | "privativa" | "terreno" | null;
  tipo: string;
  custoM2: number | null;
}) {
  if (!p.area || !p.custoM2 || p.baseArea === null || p.baseArea === "terreno") return null;
  if (["terreno", "rural"].includes(p.tipo)) return null;
  return arred(p.area * p.custoM2);
}
