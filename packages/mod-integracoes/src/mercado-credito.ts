import { z } from "zod";

export const modalidadesMercado = {
  pessoal: { codigo: "221101", nome: "Crédito pessoal não consignado - Prefixado", mensal: false },
  imobiliario_prefixado: {
    codigo: "903101",
    nome: "Financiamento imobiliário com taxas de mercado - Prefixado",
    mensal: true,
  },
  imobiliario_tr: {
    codigo: "903201",
    nome: "Financiamento imobiliário com taxas de mercado - Pós-fixado referenciado em TR",
    mensal: true,
  },
  imobiliario_ipca: {
    codigo: "903203",
    nome: "Financiamento imobiliário com taxas de mercado - Pós-fixado referenciado em IPCA",
    mensal: true,
  },
  imobiliario_regulado_prefixado: {
    codigo: "905101",
    nome: "Financiamento imobiliário com taxas reguladas - Prefixado",
    mensal: true,
  },
  imobiliario_regulado_tr: {
    codigo: "905201",
    nome: "Financiamento imobiliário com taxas reguladas - Pós-fixado referenciado em TR",
    mensal: true,
  },
  imobiliario_regulado_ipca: {
    codigo: "905203",
    nome: "Financiamento imobiliário com taxas reguladas - Pós-fixado referenciado em IPCA",
    mensal: true,
  },
} as const;
export type ModalidadeMercado = keyof typeof modalidadesMercado;
const base = "https://olinda.bcb.gov.br/olinda/servico/taxaJuros/versao/v2/odata/";
const taxa = z.number().finite();
const linha = z.object({
  Modalidade: z.string().min(1).max(250),
  InstituicaoFinanceira: z.string().min(1).max(200),
  TaxaJurosAoMes: taxa,
  TaxaJurosAoAno: taxa,
  cnpj8: z.string().regex(/^\d{8}$/),
  Posicao: z.number().int().positive(),
  InicioPeriodo: z.string().optional(),
  FimPeriodo: z.string().optional(),
  codigoSegmento: z.string().optional(),
  codigoModalidade: z.string().optional(),
  anoMes: z.string().optional(),
});
function dataValida(valor: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) throw new Error("Data inválida.");
  const n = Date.parse(`${valor}T00:00:00Z`);
  if (!Number.isFinite(n) || new Date(n).toISOString().slice(0, 10) !== valor) throw new Error("Data inválida.");
  return n;
}
/** Dados públicos agregados. Não recebe dados de tomador nem concede crédito. */
export async function consultarMercadoCredito(
  modalidade: ModalidadeMercado,
  requisitar: typeof fetch = fetch,
  agora = new Date(),
) {
  if (!Object.hasOwn(modalidadesMercado, modalidade)) throw new Error("Modalidade não disponível.");
  const m = modalidadesMercado[modalidade];
  const filtro = m.mensal ? `Modalidade eq '${m.nome}'` : `codigoSegmento eq '1' and codigoModalidade eq '${m.codigo}'`;
  // Não usar URLSearchParams: este serviço rejeita espaços codificados como +.
  const fonte = `${base}${m.mensal ? "TaxasJurosMensalPorMes" : "ConsultaUnificada"}?$top=500&$filter=${encodeURIComponent(filtro)}&$orderby=${m.mensal ? "anoMes" : "InicioPeriodo"}%20desc&$format=json`;
  const r = await requisitar(fonte, {
    headers: { accept: "application/json" },
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw new Error("Consulta pública indisponível.");
  const texto = await r.text();
  if (texto.length > 1_000_000) throw new Error("Resposta fora do limite.");
  const { value } = z.object({ value: z.array(linha).min(1).max(500) }).parse(JSON.parse(texto));
  const hoje = Date.parse(`${agora.toISOString().slice(0, 10)}T00:00:00Z`);
  const registros = value.map((d) => {
    if (d.Modalidade !== m.nome || (!m.mensal && (d.codigoModalidade !== m.codigo || d.codigoSegmento !== "1")))
      throw new Error("Modalidade incompatível.");
    if (m.mensal && !/^\d{4}-\d{2}$/.test(d.anoMes ?? "")) throw new Error("Mês inválido.");
    const inicio = m.mensal ? `${d.anoMes}-01` : (d.InicioPeriodo ?? "");
    const fim = m.mensal
      ? new Date(Date.UTC(Number(d.anoMes!.slice(0, 4)), Number(d.anoMes!.slice(5, 7)), 0)).toISOString().slice(0, 10)
      : (d.FimPeriodo ?? "");
    const i = dataValida(inicio),
      f = dataValida(fim);
    if (i > f || f > hoje) throw new Error("Período inválido.");
    return {
      inicio,
      fim,
      instituicao: d.InstituicaoFinanceira,
      cnpjBase: d.cnpj8,
      taxaMensal: d.TaxaJurosAoMes,
      taxaAnual: d.TaxaJurosAoAno,
    };
  });
  const recente = registros.reduce((a, b) => (a.inicio > b.inicio ? a : b));
  if (hoje - dataValida(recente.fim) > 90 * 86400000) throw new Error("Referência defasada.");
  const instituicoes = registros
    .filter((d) => d.inicio === recente.inicio && d.fim === recente.fim)
    .sort((a, b) => a.taxaMensal - b.taxaMensal || a.instituicao.localeCompare(b.instituicao));
  if (instituicoes.some((d) => d.taxaMensal < 0 || d.taxaMensal > 100 || d.taxaAnual < 0 || d.taxaAnual > 10000))
    throw new Error("Taxa fora dos limites de comparação.");
  if (new Set(instituicoes.map((d) => d.cnpjBase)).size !== instituicoes.length)
    throw new Error("Instituição duplicada.");
  return {
    modalidade,
    descricao: m.nome,
    inicio: recente.inicio,
    fim: recente.fim,
    consultadaEm: agora.toISOString(),
    fonte,
    instituicoes,
    limiteConsulta: 500,
    aviso:
      "Taxas agregadas informadas ao Banco Central. Não são oferta individual, CET, aprovação ou garantia de contratação. TR e IPCA podem acrescentar correção conforme contrato.",
  };
}
export type MercadoCredito = Awaited<ReturnType<typeof consultarMercadoCredito>>;
