import json

with open("/home/ubuntu/srguimaraes/packages/mod-construtora/dados/composicoes-engenharia-guimaraes.json", "r", encoding="utf-8") as f:
    composicoes = json.load(f)

content = '''// Composições Analíticas de Engenharia Guimarães Construtora
// Base SINAPI-MT com Coeficientes e Curva S

export interface InsumoComposicao {
  codigo: string;
  descricao: string;
  tipo: "material" | "mao_de_obra" | "equipamento";
  unidade: string;
  coeficiente: number;
  precoUnitario: number;
  subtotal: number;
}

export interface ComposicaoEngenharia {
  codigo: string;
  sinapiReferencia: string;
  etapaId: string;
  etapaNome: string;
  titulo: string;
  unidade: string;
  normaAbnt: string;
  descricaoTecnica: string;
  insumos: InsumoComposicao[];
  custoDireto: number;
  bdiPct: number;
  bdiValor: number;
  precoVendaUnitario: number;
}

export const COMPOSICOES_GUIMARAES: ComposicaoEngenharia[] = ''' + json.dumps(composicoes, indent=2, ensure_ascii=False) + ''';

export function buscarComposicoesGuimaraes(termo: string): ComposicaoEngenharia[] {
  const t = termo.toLowerCase().trim();
  if (!t) return COMPOSICOES_GUIMARAES;
  return COMPOSICOES_GUIMARAES.filter(
    (c) =>
      c.titulo.toLowerCase().includes(t) ||
      c.codigo.toLowerCase().includes(t) ||
      c.sinapiReferencia.toLowerCase().includes(t) ||
      c.etapaNome.toLowerCase().includes(t) ||
      c.descricaoTecnica.toLowerCase().includes(t)
  );
}

export function obterComposicoesPorEtapa(etapaId: string): ComposicaoEngenharia[] {
  return COMPOSICOES_GUIMARAES.filter((c) => c.etapaId === etapaId);
}

export interface PontoCurvaSProjecao {
  mes: number;
  rotuloMes: string;
  percentualPrevistoMes: number;
  percentualPrevistoAcumulado: number;
  valorPrevistoMesCentavos: number;
  valorPrevistoAcumuladoCentavos: number;
  percentualRealizadoAcumulado?: number;
  valorRealizadoAcumuladoCentavos?: number;
}

export function projetarCurvaS(valorTotalCentavos: number, mesesDuracao = 10): PontoCurvaSProjecao[] {
  const pontos: PontoCurvaSProjecao[] = [];
  const distribuicoesPadrao10 = [3.5, 6.5, 11.0, 15.0, 18.0, 16.0, 13.0, 9.0, 5.5, 2.5];
  
  let acumuladoPct = 0;
  for (let m = 1; m <= mesesDuracao; m++) {
    const idx = Math.min(Math.floor(((m - 1) / mesesDuracao) * distribuicoesPadrao10.length), distribuicoesPadrao10.length - 1);
    const pesoRef = distribuicoesPadrao10[idx] ?? 10.0;
    let pctMes = pesoRef * (10 / mesesDuracao);
    
    if (m === mesesDuracao) {
      pctMes = Math.max(0, 100 - acumuladoPct);
    }
    
    acumuladoPct = Math.min(100, Number((acumuladoPct + pctMes).toFixed(2)));
    if (m === mesesDuracao) acumuladoPct = 100;
    
    const valorMes = Math.round((valorTotalCentavos * (pctMes / 100)));
    const valorAcum = Math.round((valorTotalCentavos * (acumuladoPct / 100)));
    
    pontos.push({
      mes: m,
      rotuloMes: `Mês ${m < 10 ? `0${m}` : m}`,
      percentualPrevistoMes: Number(pctMes.toFixed(2)),
      percentualPrevistoAcumulado: acumuladoPct,
      valorPrevistoMesCentavos: valorMes,
      valorPrevistoAcumuladoCentavos: valorAcum,
    });
  }
  
  return pontos;
}
'''

with open("/home/ubuntu/srguimaraes/packages/mod-construtora/src/composicoes-guimaraes.ts", "w", encoding="utf-8") as f:
    f.write(content)

print("Gerado packages/mod-construtora/src/composicoes-guimaraes.ts com sucesso!")
