/**
 * Verificação de fornecedores contra a Receita Federal (BrasilAPI, pública e sem chave).
 *
 * As bibliotecas internas de materiais carregavam nomes de fornecedores com CNPJ sintético (dígito
 * verificador correto, mas empresa inexistente). Antes de gravar ou devolver um projeto de
 * detalhamento, cada fornecedor citado é conferido: só continua como fornecedor cotado quando o
 * CNPJ existe na Receita e a razão social confere. Nos demais casos o item passa para
 * "A cotar" e o frete, que era um percentual sintético, zera. Preço de referência e marca ficam,
 * porque vêm do catálogo.
 *
 * Sem rede (consulta indisponível) o fornecedor também não é apresentado como cotado: nada é
 * confirmado sem fonte.
 */

/** Consulta injetável (testes trocam por função local). */
export type ConsultaReceita = (cnpj14: string) => Promise<DadosReceita | null>;

export interface DadosReceita {
  cnpj: string;
  razaoSocial: string;
  situacaoCadastral?: string;
}

export const FORNECEDOR_A_COTAR = "A cotar — fornecedor não verificado na Receita";

export function somenteDigitos(texto: string | undefined | null): string {
  return (texto ?? "").replace(/\D/g, "");
}

/** Confere os dois dígitos verificadores do CNPJ. */
export function cnpjValido(cnpj: string | undefined | null): boolean {
  const d = somenteDigitos(cnpj);
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
  const dv = (base: string, pesos: number[]) => {
    const soma = pesos.reduce((a, p, i) => a + Number(base[i]) * p, 0);
    const r = soma % 11;
    return r < 2 ? 0 : 11 - r;
  };
  const d1 = dv(d.slice(0, 12), [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = dv(d.slice(0, 13), [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return d1 === Number(d[12]) && d2 === Number(d[13]);
}

const PALAVRAS_IGNORADAS = new Set([
  "ltda",
  "me",
  "mei",
  "epp",
  "eireli",
  "sa",
  "s",
  "a",
  "cia",
  "comercio",
  "comercial",
  "industria",
  "industrial",
  "distribuidora",
  "distribuicao",
  "atacado",
  "materiais",
  "material",
  "de",
  "da",
  "do",
  "das",
  "dos",
  "e",
]);

function palavras(texto: string): string[] {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1 && !PALAVRAS_IGNORADAS.has(w));
}

/** A razão social da Receita corresponde ao nome usado no catálogo (≥ 60% das palavras distintivas). */
export function razaoCorresponde(nomeCatalogo: string, razaoReceita: string): boolean {
  const alvo = palavras(nomeCatalogo);
  if (alvo.length === 0) return false;
  const receita = new Set(palavras(razaoReceita));
  const achadas = alvo.filter((w) => receita.has(w)).length;
  return achadas / alvo.length >= 0.6;
}

let consultaAtual: ConsultaReceita = consultaBrasilApi;
const cache = new Map<string, Promise<DadosReceita | null>>();

export function definirConsultaReceita(fn: ConsultaReceita | null): void {
  consultaAtual = fn ?? consultaBrasilApi;
  cache.clear();
}

export function limparCacheFornecedores(): void {
  cache.clear();
}

export async function consultaBrasilApi(cnpj14: string, timeoutMs = 4000): Promise<DadosReceita | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cnpj14}`, { signal: ctrl.signal });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(`BrasilAPI ${r.status}`);
    const d = (await r.json()) as { cnpj?: string; razao_social?: string; descricao_situacao_cadastral?: string };
    if (!d.cnpj || !d.razao_social) return null;
    return {
      cnpj: d.cnpj,
      razaoSocial: d.razao_social,
      ...(d.descricao_situacao_cadastral ? { situacaoCadastral: d.descricao_situacao_cadastral } : {}),
    };
  } finally {
    clearTimeout(timer);
  }
}

async function dadosDoCnpj(cnpj14: string): Promise<DadosReceita | null> {
  const emCache = cache.get(cnpj14);
  if (emCache) return emCache;
  const p = consultaAtual(cnpj14).catch(() => null);
  cache.set(cnpj14, p);
  return p;
}

export type SituacaoFornecedor = "verificado" | "inexistente" | "divergente" | "sem_cnpj" | "indisponivel";

export interface VerificacaoFornecedor {
  situacao: SituacaoFornecedor;
  dados?: DadosReceita;
}

export async function verificarFornecedor(
  nome: string,
  cnpj: string | undefined | null,
): Promise<VerificacaoFornecedor> {
  if (!cnpjValido(cnpj)) return { situacao: "sem_cnpj" };
  const dados = await dadosDoCnpj(somenteDigitos(cnpj));
  if (!dados) return { situacao: "inexistente" };
  if (!razaoCorresponde(nome, dados.razaoSocial)) return { situacao: "divergente", dados };
  return { situacao: "verificado", dados };
}

// ---------------------------------------------------------------------------
// Saneamento do projeto (tipos estruturais: evita import circular com o detalhamento)
// ---------------------------------------------------------------------------

interface OpcaoSaneavel {
  id: string;
  fornecedorId: string;
  fornecedorNome: string;
  localidadeFornecedor: string;
  cnpjFornecedor: string;
  prazoEntregaDias: number;
  freteUnitarioCentavos: number;
  tipoFrete: "CIF" | "FOB";
  transportadoraOuModal: string;
}

interface ItemSaneavel {
  id: string;
  tipoItem?: string;
  opcaoSelecionadaId: string;
  opcoesDisponiveis: OpcaoSaneavel[];
  fornecedorCotado: string;
  localidadeFornecedor: string;
  prazoEntregaDias: number;
  tipoFrete: "CIF" | "FOB";
  transportadoraOuModal: string;
  freteUnitarioCentavos: number;
  subtotalMateriaisCentavos: number;
  subtotalFreteCentavos: number;
  totalGeralItemCentavos: number;
  quantidadeFinal: number;
  analiseKyttoIa: string;
}

export interface ProjetoSaneavel {
  itens: ItemSaneavel[];
  parecerGeralKyttoIa: string;
  resumoFinanceiro: {
    totalMateriaisCentavos: number;
    totalServicosCentavos: number;
    totalFretesCentavos: number;
    totalGeralCentavos: number;
    custoPorM2Centavos: number;
    prazoConsolidadoDias: number;
    economiaEstimadaVsSinapiOficialCentavos: number;
    percentualEconomia: number;
    quantidadeFornecedoresEnvolvidos: number;
  };
  areaConstruidaM2: number;
  resumoPorEtapa?: Record<string, { totalFreteCentavos: number; totalGeralCentavos: number }>;
}

export interface RelatorioSaneamento {
  verificados: number;
  convertidosParaACotar: number;
}

const LIMITE_CONCORRENCIA = 6;

/** Sanea o projeto no lugar e devolve o relatório do que foi convertido para "A cotar". */
export async function sanearFornecedoresProjeto<P extends ProjetoSaneavel>(
  projeto: P,
): Promise<{ projeto: P; relatorio: RelatorioSaneamento }> {
  const cnpjs = new Set<string>();
  for (const item of projeto.itens)
    for (const op of item.opcoesDisponiveis ?? []) {
      const d = somenteDigitos(op.cnpjFornecedor);
      if (d) cnpjs.add(d);
    }
  const fila = [...cnpjs];
  const trabalhadores = Array.from({ length: Math.min(LIMITE_CONCORRENCIA, fila.length) }, async () => {
    for (let c = fila.pop(); c; c = fila.pop()) await dadosDoCnpj(c);
  });
  await Promise.all(trabalhadores);

  const relatorio: RelatorioSaneamento = { verificados: 0, convertidosParaACotar: 0 };
  const naoVerificados = new Map<string, string>();
  for (const cnpj of cnpjs) {
    const dados = await dadosDoCnpj(cnpj);
    if (!dados) naoVerificados.set(cnpj, "inexistente na Receita");
  }

  for (const item of projeto.itens) {
    for (const op of item.opcoesDisponiveis ?? []) {
      const d = somenteDigitos(op.cnpjFornecedor);
      const dados = d ? await dadosDoCnpj(d) : null;
      const ok = Boolean(dados) && razaoCorresponde(op.fornecedorNome, dados!.razaoSocial);
      if (ok) {
        relatorio.verificados++;
        continue;
      }
      const nomeOriginal = op.fornecedorNome;
      const motivo = d ? (naoVerificados.get(d) ?? "razão social não confere com a Receita") : "sem CNPJ";
      op.fornecedorNome = FORNECEDOR_A_COTAR;
      op.fornecedorId = "";
      op.localidadeFornecedor = "—";
      op.cnpjFornecedor = "";
      op.freteUnitarioCentavos = 0;
      op.prazoEntregaDias = Math.max(op.prazoEntregaDias, 5);
      op.tipoFrete = "FOB";
      op.transportadoraOuModal = "Retirada no fornecedor";
      if (op.id === item.opcaoSelecionadaId) {
        item.fornecedorCotado = FORNECEDOR_A_COTAR;
        item.localidadeFornecedor = "—";
        item.freteUnitarioCentavos = 0;
        item.subtotalFreteCentavos = 0;
        item.prazoEntregaDias = Math.max(item.prazoEntregaDias, 5);
        item.tipoFrete = "FOB";
        item.transportadoraOuModal = "Retirada no fornecedor";
        item.totalGeralItemCentavos = item.subtotalMateriaisCentavos;
        const nota = `Fornecedor "${nomeOriginal}" não é fornecedor verificado (${motivo}); a cotar: preço do catálogo mantido só como referência, frete não estimado.`;
        if (!item.analiseKyttoIa.includes(nota)) item.analiseKyttoIa = `${item.analiseKyttoIa} ${nota}`.trim();
        relatorio.convertidosParaACotar++;
      }
    }
    // Item sem opção escolhida também não tem fornecedor cotado real.
    if (!item.opcaoSelecionadaId) {
      item.fornecedorCotado = FORNECEDOR_A_COTAR;
      item.localidadeFornecedor = "—";
      item.freteUnitarioCentavos = 0;
      item.subtotalFreteCentavos = 0;
      item.totalGeralItemCentavos = item.subtotalMateriaisCentavos;
    }
  }

  recalcularTotais(projeto);
  return { projeto, relatorio };
}

function recalcularTotais(p: ProjetoSaneavel): void {
  const r = p.resumoFinanceiro;
  const ehServico = (i: ItemSaneavel) => i.tipoItem === "SERVICO";
  r.totalMateriaisCentavos = p.itens.filter((i) => !ehServico(i)).reduce((a, i) => a + i.subtotalMateriaisCentavos, 0);
  r.totalServicosCentavos = p.itens.filter(ehServico).reduce((a, i) => a + i.subtotalMateriaisCentavos, 0);
  r.totalFretesCentavos = p.itens.reduce((a, i) => a + i.subtotalFreteCentavos, 0);
  r.totalGeralCentavos = r.totalMateriaisCentavos + r.totalServicosCentavos + r.totalFretesCentavos;
  if (p.areaConstruidaM2 > 0) r.custoPorM2Centavos = Math.round(r.totalGeralCentavos / p.areaConstruidaM2);
  r.quantidadeFornecedoresEnvolvidos = new Set(
    p.itens.map((i) => i.fornecedorCotado).filter((f) => f && f !== "—" && f !== FORNECEDOR_A_COTAR),
  ).size;
  const estimativa = Math.round(r.totalMateriaisCentavos * 1.155 + r.totalServicosCentavos * 1.08);
  const economia = Math.max(0, estimativa - (r.totalMateriaisCentavos + r.totalServicosCentavos));
  r.economiaEstimadaVsSinapiOficialCentavos = economia;
  r.percentualEconomia = estimativa > 0 ? Math.round((economia / estimativa) * 1000) / 10 : 0;
  for (const [etapa, resumo] of Object.entries(p.resumoPorEtapa ?? {})) {
    const it = p.itens.filter((i) => (i as ItemSaneavel & { etapa?: string }).etapa === etapa);
    if (it.length === 0) continue;
    resumo.totalFreteCentavos = it.reduce((a, i) => a + i.subtotalFreteCentavos, 0);
    resumo.totalGeralCentavos = it.reduce((a, i) => a + i.totalGeralItemCentavos, 0);
  }
}
